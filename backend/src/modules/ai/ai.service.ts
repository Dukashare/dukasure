import { CohereClientV2 } from 'cohere-ai'
import type { Cohere } from 'cohere-ai'
import { config } from '../../config.js'
import type { ApiUser } from '../../auth/requireUser.js'
import { AI_OUT_OF_SCOPE_RESPONSE, AI_FALLBACK_RESPONSE, getAiSystemPrompt } from './ai.prompts.js'
import { containsSensitiveRequest, isExplicitSupportRequest, isOutOfScopeRequest, sanitizeAiMessageForStorage, sanitizeAiText } from './ai.guardrails.js'
import { executeAiTool, getAiToolsForUser } from './ai.tools.js'

export type AiChatRequest = {
  message: string
  user?: ApiUser
  conversationId?: string
  guestSessionId?: string
  history: Array<{ role: 'user' | 'assistant'; content: string }>
  context?: { page?: string; productId?: string }
}

export type AiChatResponse = {
  message: string
  products: unknown[]
  orders: unknown[]
  vendors: unknown[]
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

function extractMarketplaceResults(results: unknown[]) {
  const products: unknown[] = []
  const orders: unknown[] = []
  const vendors: unknown[] = []
  for (const result of results) {
    if (!result || typeof result !== 'object') continue
    const record = result as Record<string, unknown>
    if (Array.isArray(record.products)) products.push(...record.products)
    if (Array.isArray(record.orders)) orders.push(...record.orders)
    if (Array.isArray(record.vendors)) vendors.push(...record.vendors)
    if (record.product && typeof record.product === 'object') products.push(record.product)
    if (record.order && typeof record.order === 'object' && record.authorized === true) orders.push(record.order)
    if (record.vendor && typeof record.vendor === 'object') vendors.push(record.vendor)
  }
  return { products, orders, vendors }
}

export async function createAiChat(request: AiChatRequest): Promise<AiChatResponse> {
  const safetyText = request.message.trim()
  const requesterRole = request.user?.role ?? 'guest'
  if (containsSensitiveRequest(safetyText)) {
    console.info(JSON.stringify({ event: 'ai_request_denied', role: requesterRole, reason: 'sensitive_request' }))
    return {
      message: 'I cannot collect passwords, M-PESA PINs, authentication tokens, or national ID numbers. Never share those details. I can still help with public marketplace questions or your order if you sign in.',
      products: [],
      orders: [],
      vendors: [],
      sourceReferences: [],
      toolCalls: [],
    }
  }

  if (isOutOfScopeRequest(safetyText, request.history.slice(-4).map((item) => item.content))) {
    console.info(JSON.stringify({ event: 'ai_request_denied', role: requesterRole, reason: 'out_of_scope' }))
    return {
      message: AI_OUT_OF_SCOPE_RESPONSE,
      products: [],
      orders: [],
      vendors: [],
      sourceReferences: [],
      toolCalls: [],
    }
  }

  const client = getClient()
  const role = request.user?.role === 'buyer' || request.user?.role === 'vendor'
    ? request.user.role
    : 'guest'
  const history: Cohere.ChatMessages = request.history.map((item) => ({
    role: item.role,
    content: sanitizeAiText(sanitizeAiMessageForStorage(item.content)),
  }))
  const messages: Cohere.ChatMessages = [
    { role: 'system', content: getAiSystemPrompt(role) },
    ...history,
    { role: 'user', content: sanitizeAiText(safetyText) },
  ]

  const toolResults: unknown[] = []
  const toolCalls: string[] = []
  const sourceReferences: Array<{ slug: string; title: string; source: string }> = []
  const allowSupportTicket = isExplicitSupportRequest(safetyText)
  const tools = getAiToolsForUser(request.user, allowSupportTicket)
  let response = await client.chat({
    model: config.COHERE_CHAT_MODEL,
    messages,
    tools,
    strictTools: true,
    maxTokens: config.AI_MAX_TOKENS,
    temperature: config.AI_TEMPERATURE,
  })

  let supportTicketCreated = false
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
        if (name === 'create_support_ticket' && supportTicketCreated) {
          const result = { created: false, message: 'A support ticket was already created for this conversation.' }
          toolResults.push(result)
          messages.push({
            role: 'tool',
            toolCallId: call.id,
            content: JSON.stringify(result),
          })
          continue
        }
        const result = await executeAiTool(
          name,
          call.function?.arguments ?? '{}',
          request.user,
          request.conversationId,
          allowSupportTicket,
          request.guestSessionId,
        )
        toolResults.push(result)
        if (name === 'create_support_ticket' && typeof result === 'object' && result !== null && 'created' in result && result.created === true) {
          supportTicketCreated = true
        }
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
      tools,
      strictTools: true,
      maxTokens: config.AI_MAX_TOKENS,
      temperature: config.AI_TEMPERATURE,
    })
  }

  const text = contentText(response.message).trim() || AI_FALLBACK_RESPONSE
  const { products, orders, vendors } = extractMarketplaceResults(toolResults)
  return {
    message: text,
    products,
    orders,
    vendors,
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

