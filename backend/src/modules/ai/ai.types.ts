export type AiRole = 'system' | 'user' | 'assistant' | 'tool'

export type AiConversationSummary = {
  id: string
  title: string
  status: 'active' | 'archived' | 'deleted'
  createdAt: string
  updatedAt: string
}

export type AiChatResult = {
  conversationId: string
  message: string
  products: unknown[]
  orders: unknown[]
  sourceReferences: Array<{ slug: string; title: string; source: string }>
  toolCalls: string[]
}
