import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Bot, CircleHelp, LoaderCircle, Send, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest } from '@/lib/api'
import { useAuth } from '@/store/AuthState'
import { useLocaleText } from '@/store/AppState'
import { formatKes } from '@/lib/format'

type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  products?: AiProduct[]
  orders?: AiOrder[]
  vendors?: AiVendor[]
  sourceReferences?: Array<{ slug: string; title: string; source: string }>
}

type AiProduct = {
  id: string
  name: { en: string; sw: string }
  priceKes?: number | null
  stock: number
  imageUrl?: string | null
  vendorName?: string
  vendorStatus?: string
  status?: string
  qualityGrades?: Array<{
    code: string
    name: string
    priceKes: number
    stock: number
    minimumOrderQuantity: number
  }>
}

type AiVendor = {
  id: string
  displayName: string
  city: string
  status: string
  approvedListingCount?: number
}

type AiOrder = {
  id: string
  amountKes: number
  orderStatus: string
  paymentStatus: string
  escrowStatus: string
  deliveryConfirmedAt?: string | null
}

type ChatResponse = {
  conversationId: string
  message: string
  products: AiProduct[]
  orders: AiOrder[]
  vendors: AiVendor[]
  sourceReferences: Array<{ slug: string; title: string; source: string }>
}

function getGuestId() {
  const existing = sessionStorage.getItem('dukasure-ai-guest')
  if (existing) return existing
  const created = crypto.randomUUID()
  sessionStorage.setItem('dukasure-ai-guest', created)
  return created
}

export function AIAssistant() {
  const { user, role, loading: authLoading } = useAuth()
  const text = useLocaleText()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [conversationId, setConversationId] = useState(() => localStorage.getItem('dukasure-ai-conversation') ?? undefined)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const suggestedPrompts = role === 'vendor'
    ? ['Check my listings', 'How do I manage inventory?', 'Check my vendor orders', 'Explain vendor verification', 'Help me contact support']
    : role === 'buyer'
      ? ['Find products for me', 'Compare products', 'Check my orders', 'Help with an M-Pesa payment', 'Explain how escrow works', 'Help me contact support']
      : ['Find products for me', 'Compare products', 'Explain how M-Pesa checkout works', 'Explain how escrow works', 'Help me contact support']

  useEffect(() => {
    if (!open || historyLoaded || !conversationId) return
    let cancelled = false
    async function loadHistory() {
      try {
        const guestId = getGuestId()
        const response = await apiRequest<{ messages: Array<{ id: string; role: string; content: string }> }>(
          `/ai/conversations/${conversationId}`,
          { headers: { 'x-ai-guest-id': guestId } },
          user,
        )
        if (cancelled) return
        setMessages(response.messages
          .filter((message) => message.role === 'user' || message.role === 'assistant')
          .map((message) => ({
            id: message.id,
            role: message.role as 'user' | 'assistant',
            content: message.content,
          }))
        )
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Could not load conversation history.')
      } finally {
        if (!cancelled) setHistoryLoaded(true)
      }
    }
    void loadHistory()
    return () => { cancelled = true }
  }, [open, historyLoaded, conversationId, user])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  if ((user && authLoading) || role === 'operations') return null

  async function sendMessage(event?: FormEvent, preset?: string) {
    event?.preventDefault()
    const text = (preset ?? input).trim()
    if (!text || loading) return
    setInput('')
    setError('')
    setLoading(true)
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: text }
    setMessages((current) => [...current, userMessage])

    try {
      const guestId = getGuestId()
      const response = await apiRequest<ChatResponse>('/ai/chat', {
        method: 'POST',
        headers: { 'x-ai-guest-id': guestId },
        body: JSON.stringify({ conversationId, message: text, context: {} }),
      }, user)
      setConversationId(response.conversationId)
      localStorage.setItem('dukasure-ai-conversation', response.conversationId)
      setMessages((current) => [...current, {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: response.message,
        products: response.products,
        orders: response.orders,
        vendors: response.vendors,
        sourceReferences: response.sourceReferences,
      }])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not reach DUKASURE AI.')
    } finally {
      setLoading(false)
    }
  }

  async function clearConversation() {
    if (conversationId) {
      try {
        await apiRequest(`/ai/conversations/${conversationId}`, {
          method: 'DELETE',
          headers: { 'x-ai-guest-id': getGuestId() },
        }, user)
      } catch {
        // The local UI still clears immediately so a transient network error does not strand the chat.
      }
    }
    localStorage.removeItem('dukasure-ai-conversation')
    setConversationId(undefined)
    setHistoryLoaded(true)
    setMessages([])
    setError('')
  }

  async function escalate() {
    if (!user) {
      setError('Sign in to create a support ticket linked to your DUKASURE account.')
      return
    }
    setLoading(true)
    setError('')
    try {
      await apiRequest('/ai/support/escalate', {
        method: 'POST',
        body: JSON.stringify({
          conversationId,
          category: 'other',
          subject: 'DUKASURE AI human support request',
          description: 'The customer requested human support while using DUKASURE AI.',
        }),
      }, user)
      setMessages((current) => [...current, {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Your human support request was submitted. A DUKASURE operator can follow up through your account.',
      }])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not create a support request.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {open ? (
        <section
          role="dialog"
          aria-label="DUKASURE AI assistant"
          className="glass-panel glass-panel-mobile-solid fixed inset-0 z-50 flex flex-col bg-surface sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[620px] sm:max-h-[calc(100dvh-7rem)] sm:w-[390px] sm:rounded-card sm:border sm:border-line sm:shadow-2xl"
        >
          <header className="flex min-h-16 items-center gap-3 border-b border-line px-4">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-brand text-on-brand"><Bot size={20} /></div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display font-bold">DUKASURE AI</h2>
              <p className="truncate text-xs text-muted">Your marketplace assistant</p>
            </div>
            {messages.length ? <button type="button" onClick={() => void clearConversation()} className="grid h-10 w-10 place-items-center rounded-control text-muted hover:bg-soft" aria-label="Clear conversation"><Trash2 size={17} /></button> : null}
            <button type="button" onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-control text-muted hover:bg-soft" aria-label="Close assistant"><X size={20} /></button>
          </header>

          <div ref={scrollRef} className="scroll-row flex-1 overflow-y-auto px-4 py-4" aria-live="polite">
            {!messages.length ? (
              <div className="animate-fade-in-up">
                <div className="rounded-card bg-trust p-4">
                  <p className="font-semibold">Find, compare, and track with confidence.</p>
                  <p className="mt-1 text-sm leading-5 text-muted">Ask about real DUKASURE listings, your own orders, M-PESA status, or escrow.</p>
                </div>
                <div className="mt-4 grid gap-2">
                  {suggestedPrompts.map((prompt) => (
                    <button key={prompt} type="button" onClick={() => void sendMessage(undefined, prompt)} className="min-h-11 rounded-control border border-line bg-surface px-3 text-left text-sm font-medium hover:border-primary/40">{prompt}</button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-3">
              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[88%] rounded-card px-3 py-2.5 text-sm leading-5 ${message.role === 'user' ? 'bg-brand text-on-brand' : 'border border-line bg-canvas text-ink'}`}>
                    {message.role === 'assistant' ? <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-primary">DUKASURE AI</span> : null}
                    <p className="whitespace-pre-wrap">{message.content}</p>
                    {message.products?.length ? (
                      <div className="mt-3 grid gap-2">
                        {message.products.slice(0, 5).map((product) => (
                          <Link key={product.id} to={`/products/${product.id}`} className="flex gap-3 rounded-control border border-line bg-surface p-2 text-ink">
                            {product.imageUrl ? <img src={product.imageUrl} alt="" className="h-14 w-14 rounded-control object-cover" /> : <div className="grid h-14 w-14 place-items-center rounded-control bg-soft"><Bot size={18} /></div>}
                            <span className="min-w-0 flex-1">
                              <span className="block line-clamp-2 font-semibold">{text(product.name)}</span>
                              <span className="mt-1 block text-xs text-primary">
                                {product.qualityGrades?.length
                                  ? `From ${formatKes(Math.min(...product.qualityGrades.map((grade) => grade.priceKes)))} · ${product.qualityGrades.reduce((sum, grade) => sum + grade.stock, 0)} across grades`
                                  : `${product.priceKes == null ? 'Price unavailable' : formatKes(product.priceKes)} · ${product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}`}
                              </span>
                              {product.qualityGrades?.length ? (
                                <span className="mt-1 block text-xs text-muted">
                                  {product.qualityGrades.slice(0, 3).map((grade) => `${grade.name}: ${formatKes(grade.priceKes)}, stock ${grade.stock}, MOQ ${grade.minimumOrderQuantity}`).join(' · ')}
                                </span>
                              ) : null}
                              {product.status ? <span className="mt-1 block text-xs text-muted">Listing status: {product.status}</span> : null}
                            </span>
                          </Link>
                        ))}
                      </div>
                    ) : null}
                    {message.vendors?.length ? (
                      <div className="mt-3 grid gap-2">
                        {message.vendors.slice(0, 5).map((vendor) => {
                          const contents = (
                            <>
                              <span className="block font-semibold">{vendor.displayName}</span>
                              <span className="mt-1 block text-xs text-muted">{vendor.city} · {vendor.status}{vendor.approvedListingCount === undefined ? '' : ` · ${vendor.approvedListingCount} approved listings`}</span>
                            </>
                          )
                          return vendor.status === 'verified'
                            ? <Link key={vendor.id} to={`/vendors/${vendor.id}`} className="block rounded-control border border-line bg-surface p-2 text-ink">{contents}</Link>
                            : <div key={vendor.id} className="rounded-control border border-line bg-surface p-2 text-ink">{contents}</div>
                        })}
                      </div>
                    ) : null}
                    {message.sourceReferences?.length ? (
                      <p className="mt-3 border-t border-line pt-2 text-xs text-muted">
                        DUKASURE sources: {message.sourceReferences.map((source) => source.title).join(', ')}
                      </p>
                    ) : null}
                    {message.orders?.length ? (
                      <div className="mt-3 grid gap-2">
                        {message.orders.slice(0, 5).map((order) => (
                          <Link key={order.id} to={`/orders/${order.id}`} className="block rounded-control border border-line bg-surface p-2 text-ink">
                            <span className="font-semibold">Order {order.id.slice(0, 8)}</span>
                            <span className="mt-1 block text-xs text-muted">{formatKes(order.amountKes)} · {order.orderStatus} · {order.paymentStatus}{order.deliveryConfirmedAt ? ' · Delivery confirmed' : ''}</span>
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
              {loading ? (
                <div className="flex items-center gap-2 text-xs text-muted"><LoaderCircle size={15} className="animate-spin" />DUKASURE AI is thinking...</div>
              ) : null}
            </div>
          </div>

          {error ? (
            <div role="alert" className="mx-4 mb-2 rounded-control bg-alert p-3 text-xs text-alert-ink">
              <p>{error}</p>
              {messages.some((message) => message.role === 'user') ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    const lastUserMessage = [...messages].reverse().find((message) => message.role === 'user')
                    if (lastUserMessage) void sendMessage(undefined, lastUserMessage.content)
                  }}
                  className="mt-2 mr-3 min-h-10 font-semibold underline disabled:opacity-50"
                >Try last message again</button>
              ) : null}
              <button type="button" onClick={() => void escalate()} className="mt-2 inline-flex min-h-10 items-center gap-2 font-semibold"><CircleHelp size={15} />Ask for human support</button>
            </div>
          ) : (
            <button type="button" onClick={() => void escalate()} className="mx-4 mb-2 inline-flex min-h-10 items-center justify-center gap-2 rounded-control text-xs font-semibold text-primary"><CircleHelp size={15} />Human support</button>
          )}

          <form onSubmit={(event) => void sendMessage(event)} className="flex gap-2 border-t border-line p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <label htmlFor="dukasure-ai-input" className="sr-only">Message DUKASURE AI</label>
            <input
              id="dukasure-ai-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={2000}
              placeholder="Ask DUKASURE AI..."
              className="h-12 min-w-0 flex-1 rounded-control border border-line bg-canvas px-3 text-sm"
            />
            <button type="submit" disabled={loading || !input.trim()} className="grid h-12 w-12 shrink-0 place-items-center rounded-control bg-brand text-on-brand disabled:opacity-50" aria-label="Send message"><Send size={18} /></button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`fixed z-50 grid h-14 w-14 place-items-center rounded-full bg-brand text-on-brand shadow-[0_8px_24px_rgba(8,11,49,0.24)] ring-1 ring-white/20 transition-transform duration-200 hover:scale-105 ${user ? 'bottom-[calc(env(safe-area-inset-bottom)+5.25rem)]' : 'bottom-[calc(env(safe-area-inset-bottom)+1rem)]'} right-20 lg:bottom-6 lg:right-6`}
        aria-label={open ? 'Close DUKASURE AI' : 'Open DUKASURE AI'}
      >
        {open ? <X size={22} /> : <Bot size={24} />}
      </button>
    </>
  )
}
