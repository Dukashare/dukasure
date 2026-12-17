import { CohereClientV2 } from 'cohere-ai'
import type { Cohere } from 'cohere-ai'
import { config } from '../../config.js'
import type { ApiUser } from '../../auth/requireUser.js'
import { AI_SYSTEM_PROMPT, AI_FALLBACK_RESPONSE } from './ai.prompts.js'
import { containsSensitiveRequest, sanitizeAiText } from './ai.guardrails.js'
import { AI_TOOL_DEFINITIONS, executeAiTool } from './ai.tools.js'

export type AiChatRequest = {
  message: string
  user?: ApiUser
  conversationId: string
  history: Array<{ role: 'user' | 'assistant'; content: string }>
  context?: { page?: string; productId?: string }
}

export type AiChatResponse = {
  message: string
  products: unknown[]
  orders: unknown[]
  sourceReferences: Array<{ slug: string; title: string; source: string }>
  toolCalls: string[]
  usage?: Record<string, number>
}

let cohereClient: CohereClientV2 | undefined

function getClient() {
  if (!config.COHERE_API_KEY) throw new Error('Cohere is not configured')
  cohereClient ??= new CohereClientV2({
    token: config.COHERE_API_KEY,
    timeoutInSeconds: 30,
    maxRetries: 1,
  })
  return cohereClient
}

function contentText(message: Cohere.AssistantMessageResponse) {
  return (message.content ?? [])
    .filter((item) => item.type === 'text')
    .map((item) => item.text)
    .join('')
}

function extractProductsAndOrders(results: unknown[]) {
  const products: unknown[] = []
  const orders: unknown[] = []
  for (const result of results) {
    if (!result || typeof result !== 'object') continue
    const record = result as Record<string, unknown>
    if (Array.isArray(record.products)) products.push(...record.products)
    if (Array.isArray(record.orders)) orders.push(...record.orders)
  }
  return { products, orders }
}

export async function createAiChat(request: AiChatRequest): Promise<AiChatResponse> {
  const safetyText = request.message.trim()
  if (containsSensitiveRequest(safetyText)) {
    return {
      message: 'I cannot collect passwords, M-PESA PINs, authentication tokens, or national ID numbers. Never share those details. I can still help with public marketplace questions or your order if you sign in.',
      products: [],
      orders: [],
      sourceReferences: [],
      toolCalls: [],
    }
  }

  const client = getClient()
  const history: Cohere.ChatMessages = request.history.map((item) => ({
    role: item.role,
    content: item.content,
  }))
  const contextLine = [
    request.context?.page ? `Current page: ${request.context.page}` : null,
    request.context?.productId ? `Current product identifier: ${request.context.productId}` : null,
  ].filter(Boolean).join('\n')

  const messages: Cohere.ChatMessages = [
    { role: 'system', content: AI_SYSTEM_PROMPT + (contextLine ? `\n${contextLine}` : '') },
    ...history,
    { role: 'user', content: sanitizeAiText(safetyText) },
  ]

  const toolResults: unknown[] = []
  const toolCalls: string[] = []
  const sourceReferences: Array<{ slug: string; title: string; source: string }> = []
  let response = await client.chat({
    model: config.COHERE_CHAT_MODEL,
    messages,
    tools: AI_TOOL_DEFINITIONS,
    strictTools: true,
    maxTokens: config.AI_MAX_TOKENS,
    temperature: config.AI_TEMPERATURE,
  })

  for (let cycle = 0; cycle < 3 && response.message.toolCalls?.length; cycle += 1) {
    const assistantToolCalls = response.message.toolCalls
    messages.push({
      role: 'assistant',
      toolCalls: assistantToolCalls,
      content: response.message.content,
    })

    for (const call of assistantToolCalls) {
      const name = call.function?.name
      if (!name) continue
      toolCalls.push(name)
      try {
        const result = await executeAiTool(
          name,
          call.function?.arguments ?? '{}',
          request.user,
          request.conversationId,
        )
        toolResults.push(result)
        if (typeof result === 'object' && result !== null) {
          const record = result as Record<string, unknown>
          if (Array.isArray(record.references)) {
            for (const reference of record.references) {
              if (reference && typeof reference === 'object') {
                const item = reference as { slug?: string; title?: string; source?: string }
                if (item.slug && item.title && item.source) sourceReferences.push(item as { slug: string; title: string; source: string })
              }
            }
          }
        }
        messages.push({
          role: 'tool',
          toolCallId: call.id,
          content: JSON.stringify(result).slice(0, 12000),
        })
      } catch (error) {
        toolResults.push({ error: 'Tool execution failed. Do not infer unavailable data.' })
        messages.push({
          role: 'tool',
          toolCallId: call.id,
          content: JSON.stringify({ error: 'Tool execution failed. Do not infer unavailable data.' }),
        })
      }
    }

    response = await client.chat({
      model: config.COHERE_CHAT_MODEL,
      messages,
      tools: AI_TOOL_DEFINITIONS,
      strictTools: true,
      maxTokens: config.AI_MAX_TOKENS,
      temperature: config.AI_TEMPERATURE,
    })
  }

  const text = contentText(response.message).trim() || AI_FALLBACK_RESPONSE
  const { products, orders } = extractProductsAndOrders(toolResults)
  return {
    message: text,
    products,
    orders,
    sourceReferences,
    toolCalls,
    usage: response.usage
      ? {
          inputTokens: response.usage.billedUnits?.inputTokens ?? 0,
          outputTokens: response.usage.billedUnits?.outputTokens ?? 0,
        }
      : undefined,
  }
}

