import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { pool } from '../../db/pool.js'
import { optionalRequireUser, requireRole, requireUser } from '../../auth/requireUser.js'
import { config } from '../../config.js'
import { chatSchema, feedbackSchema, supportSchema } from './ai.schemas.js'
import { MAX_AI_CONTEXT_MESSAGES, sanitizeAiMessageForStorage } from './ai.guardrails.js'
import { createAiChat } from './ai.service.js'

export const aiRouter = Router()

const aiRateLimit = rateLimit({
  windowMs: 60_000,
  limit: config.AI_RATE_LIMIT,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'AI request rate limit reached. Please wait before sending another message.' },
})

function guestSessionId(req: { header(name: string): string | undefined }) {
  const value = req.header('x-ai-guest-id')
  return value && value.length <= 128 ? value : null
}

async function ownsConversation(conversationId: string, userId?: string, guestId?: string | null) {
  const result = await pool.query<{ id: string }>(
    `SELECT id FROM ai_conversations
     WHERE id = $1
       AND (
         ($2::uuid IS NOT NULL AND user_id = $2)
         OR ($3::text IS NOT NULL AND guest_session_id = $3)
       )
       AND status <> 'deleted'`,
    [conversationId, userId ?? null, guestId ?? null],
  )
  return Boolean(result.rowCount)
}

aiRouter.post('/chat', aiRateLimit, optionalRequireUser, async (req, res, next) => {
  const parsed = chatSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid AI chat request', details: parsed.error.flatten() })
    return
  }

  const guestId = guestSessionId(req)
  if (!req.user && !guestId) {
    res.status(400).json({ error: 'A signed-in account or guest session is required' })
    return
  }
  if (req.user?.role === 'operations') {
    res.status(403).json({ error: 'DUKASURE AI is not enabled for operations accounts' })
    return
  }

  const storedMessage = sanitizeAiMessageForStorage(parsed.data.message)
  const client = await pool.connect()
  let clientReleased = false
  try {
    await client.query('BEGIN')
    let conversationId = parsed.data.conversationId
    if (conversationId) {
      const owned = await client.query(
        `SELECT id FROM ai_conversations
         WHERE id = $1
           AND (($2::uuid IS NOT NULL AND user_id = $2)
             OR ($3::text IS NOT NULL AND guest_session_id = $3))
           AND status <> 'deleted'`,
        [conversationId, req.user?.id ?? null, guestId],
      )
      if (!owned.rowCount) {
        await client.query('ROLLBACK')
        res.status(404).json({ error: 'Conversation not found' })
        return
      }
    } else {
      const created = await client.query<{ id: string }>(
        `INSERT INTO ai_conversations (user_id, guest_session_id, title)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [
          req.user?.id ?? null,
          req.user ? null : guestId,
          storedMessage.slice(0, 60),
        ],
      )
      conversationId = created.rows[0].id
    }

    await client.query(
      `INSERT INTO ai_messages (conversation_id, role, content)
       VALUES ($1, 'user', $2)`,
      [
        conversationId,
        storedMessage,
      ],
    )

    const historyResult = await client.query<{ role: 'user' | 'assistant'; content: string }>(
      `SELECT role, content FROM ai_messages
       WHERE conversation_id = $1 AND role IN ('user', 'assistant')
       ORDER BY created_at DESC LIMIT $2`,
      [conversationId, MAX_AI_CONTEXT_MESSAGES],
    )
    const history = historyResult.rows.reverse()
      .filter((item) => item.role === 'user' || item.role === 'assistant')
      .slice(-MAX_AI_CONTEXT_MESSAGES)
    // The current user message was just persisted; pass it exactly once below.
    if (history.at(-1)?.role === 'user') history.pop()

    await client.query('COMMIT')
    client.release()
    clientReleased = true

    let result
    try {
      result = await createAiChat({
        message: parsed.data.message,
        user: req.user,
        conversationId,
        guestSessionId: guestId ?? undefined,
        history,
        context: parsed.data.context,
      })
    } catch (error) {
      const errorName = error instanceof Error ? error.name : 'UnknownError'
      const reason = error instanceof Error && error.message === 'Cohere is not configured'
        ? 'not_configured'
        : 'provider_failure'
      const statusCandidate = typeof error === 'object' && error !== null
        ? ('statusCode' in error ? error.statusCode : 'status' in error ? error.status : undefined)
        : undefined
      const statusCode = typeof statusCandidate === 'number' && Number.isInteger(statusCandidate)
        ? statusCandidate
        : undefined
      console.error(JSON.stringify({
        event: 'ai_provider_request_failed',
        errorName,
        reason,
        ...(statusCode === undefined ? {} : { statusCode }),
      }))
      res.status(503).json({ error: 'DUKASURE AI is temporarily unavailable. Your message is saved; please retry shortly or contact support.' })
      return
    }

    await pool.query(
      `INSERT INTO ai_messages (conversation_id, role, content, tool_name, tool_call_metadata, token_usage)
       VALUES ($1, 'assistant', $2, $3, $4, $5)`,
      [
        conversationId,
        result.message,
        result.toolCalls[0] ?? null,
        JSON.stringify(result.toolCalls.length ? { tools: result.toolCalls } : null),
        JSON.stringify(result.usage ?? null),
      ],
    )
    await pool.query(
      `UPDATE ai_conversations SET updated_at = now() WHERE id = $1`,
      [conversationId],
    )

    res.json({
      conversationId,
      message: result.message,
      products: result.products,
      orders: result.orders,
      vendors: result.vendors,
      sourceReferences: result.sourceReferences,
      toolCalls: result.toolCalls,
    })
  } catch (error) {
    if (!clientReleased) {
      await client.query('ROLLBACK').catch(() => undefined)
      client.release()
    }
    next(error)
  }
})

aiRouter.get('/conversations', requireUser, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, title, status, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM ai_conversations
       WHERE user_id = $1 AND status <> 'deleted'
       ORDER BY updated_at DESC LIMIT 50`,
      [req.user!.id],
    )
    res.json({ conversations: result.rows })
  } catch (error) {
    next(error)
  }
})

aiRouter.get('/conversations/:id', optionalRequireUser, async (req, res, next) => {
  const id = z.string().uuid().safeParse(req.params.id)
  if (!id.success) {
    res.status(400).json({ error: 'Invalid conversation ID' })
    return
  }
  const guestId = guestSessionId(req)
  try {
    if (!(await ownsConversation(id.data, req.user?.id, guestId))) {
      res.status(404).json({ error: 'Conversation not found' })
      return
    }
    const conversation = await pool.query(
      `SELECT id, title, status, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM ai_conversations WHERE id = $1`,
      [id.data],
    )
    const messages = await pool.query(
      `SELECT id, role, content, tool_name AS "toolName",
              tool_call_metadata AS "toolCallMetadata", token_usage AS "tokenUsage", created_at AS "createdAt"
       FROM ai_messages WHERE conversation_id = $1
       ORDER BY created_at ASC LIMIT 200`,
      [id.data],
    )
    res.json({ conversation: conversation.rows[0], messages: messages.rows })
  } catch (error) {
    next(error)
  }
})

aiRouter.delete('/conversations/:id', optionalRequireUser, async (req, res, next) => {
  const id = z.string().uuid().safeParse(req.params.id)
  if (!id.success) {
    res.status(400).json({ error: 'Invalid conversation ID' })
    return
  }
  const guestId = guestSessionId(req)
  try {
    const removed = await pool.query(
      `DELETE FROM ai_conversations
       WHERE id = $1 AND status <> 'deleted'
         AND (($2::uuid IS NOT NULL AND user_id = $2)
           OR ($3::text IS NOT NULL AND guest_session_id = $3))
       RETURNING id`,
      [id.data, req.user?.id ?? null, guestId],
    )
    if (!removed.rowCount) {
      res.status(404).json({ error: 'Conversation not found' })
      return
    }
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

aiRouter.post('/conversations/:id/feedback', requireUser, async (req, res, next) => {
  const conversationId = z.string().uuid().safeParse(req.params.id)
  if (!conversationId.success) {
    res.status(400).json({ error: 'Invalid conversation ID' })
    return
  }
  const parsed = feedbackSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid feedback', details: parsed.error.flatten() })
    return
  }
  try {
    const owned = await pool.query(
      `SELECT 1 FROM ai_conversations WHERE id = $1 AND user_id = $2 AND status <> 'deleted'`,
      [conversationId.data, req.user!.id],
    )
    if (!owned.rowCount) {
      res.status(404).json({ error: 'Conversation not found' })
      return
    }
    const message = await pool.query(
      `SELECT 1 FROM ai_messages WHERE id = $1 AND conversation_id = $2 AND role = 'assistant'`,
      [parsed.data.messageId, conversationId.data],
    )
    if (!message.rowCount) {
      res.status(404).json({ error: 'Message not found' })
      return
    }
    await pool.query(
      `INSERT INTO ai_feedback (conversation_id, message_id, user_id, rating, feedback)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT DO NOTHING`,
      [conversationId.data, parsed.data.messageId, req.user!.id, parsed.data.rating, parsed.data.feedback ?? null],
    )
    res.status(201).json({ feedback: 'received' })
  } catch (error) {
    next(error)
  }
})

aiRouter.post('/support/escalate', requireUser, requireRole('buyer', 'vendor'), async (req, res, next) => {
  const parsed = supportSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid support request', details: parsed.error.flatten() })
    return
  }
  try {
    if (parsed.data.orderId) {
      const owned = req.user!.role === 'buyer'
        ? await pool.query(
          `SELECT 1 FROM orders WHERE id = $1 AND buyer_id = $2`,
          [parsed.data.orderId, req.user!.id],
        )
        : await pool.query(
          `SELECT 1 FROM orders o JOIN vendors v ON v.id = o.vendor_id
           WHERE o.id = $1 AND v.owner_user_id = $2`,
          [parsed.data.orderId, req.user!.id],
        )
      if (!owned.rowCount) {
        res.status(404).json({ error: 'Order not found in your account' })
        return
      }
    }
    if (parsed.data.conversationId) {
      if (!(await ownsConversation(parsed.data.conversationId, req.user!.id, guestSessionId(req)))) {
        res.status(404).json({ error: 'Conversation not found' })
        return
      }
    }
    const result = await pool.query(
      `INSERT INTO ai_support_tickets (user_id, conversation_id, category, subject, description, order_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, status, created_at AS "createdAt"`,
      [
        req.user!.id,
        parsed.data.conversationId ?? null,
        parsed.data.category,
        parsed.data.subject,
        parsed.data.description,
        parsed.data.orderId ?? null,
      ],
    )
    res.status(201).json({ ticket: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

aiRouter.get('/health', requireUser, requireRole('operations'), (_req, res) => {
  res.json({
    configured: Boolean(config.COHERE_API_KEY),
    model: config.COHERE_CHAT_MODEL,
    embeddingModel: config.COHERE_EMBED_MODEL,
  })
})
