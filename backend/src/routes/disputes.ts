import { Router } from 'express'
import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import { pool } from '../db/pool.js'
import { requireUser } from '../auth/requireUser.js'
import { buildBrief } from '../ai/disputeBrief.js'

export const disputesRouter = Router()

function requireOperations(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'operations') { res.status(403).json({ error: 'Operations access required' }); return }
  next()
}

const idSchema = z.string().uuid()

const openSchema = z.object({
  orderId: z.string().uuid(),
  reasonCode: z.enum(['not_delivered', 'not_as_described', 'damaged', 'missing_items', 'other']),
  details: z.string().trim().min(10).max(2000),
}).strict()

// Buyer opens a dispute. Order must be paid (escrow held) and not yet completed; this freezes the escrow.
disputesRouter.post('/', requireUser, async (req, res, next) => {
  const body = openSchema.safeParse(req.body)
  if (req.user?.role !== 'buyer') { res.status(403).json({ error: 'Only buyer accounts can open disputes' }); return }
  if (!body.success) { res.status(400).json({ error: 'Invalid dispute', details: body.error.flatten() }); return }
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const order = await client.query<{ orderStatus: string }>(
      `SELECT order_status AS "orderStatus" FROM orders
       WHERE id = $1 AND buyer_id = $2 AND escrow_status = 'held'
         AND order_status IN ('placed', 'preparing', 'out_for_delivery', 'delivered')
       FOR UPDATE`,
      [body.data.orderId, req.user.id],
    )
    if (!order.rowCount) {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'Order not found or not eligible for a dispute' })
      return
    }
    const dispute = await client.query<{ id: string }>(
      `INSERT INTO disputes (order_id, opened_by, reason_code, details) VALUES ($1, $2, $3, $4)
       ON CONFLICT DO NOTHING RETURNING id`,
      [body.data.orderId, req.user.id, body.data.reasonCode, body.data.details],
    )
    if (!dispute.rowCount) {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'A dispute is already open for this order' })
      return
    }
    await client.query(`UPDATE orders SET order_status = 'disputed', updated_at = now() WHERE id = $1`, [body.data.orderId])
    await client.query(
      `INSERT INTO order_events (order_id, actor_user_id, event_type, from_status, to_status, note)
       VALUES ($1, $2, 'dispute_opened', $3, 'disputed', $4)`,
      [body.data.orderId, req.user.id, order.rows[0].orderStatus, body.data.reasonCode],
    )
    await client.query('COMMIT')
    res.status(201).json({ disputeId: dispute.rows[0].id })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally { client.release() }
})

disputesRouter.get('/', requireUser, requireOperations, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT d.id, d.order_id AS "orderId", d.reason_code AS "reasonCode", d.created_at AS "createdAt",
              o.amount_kes AS "amountKes"
       FROM disputes d JOIN orders o ON o.id = d.order_id
       WHERE d.status = 'open' ORDER BY d.created_at LIMIT 100`,
    )
    res.json({ disputes: result.rows })
  } catch (error) { next(error) }
})

// Advisory case brief. Saved for later comparison with the human decision.
disputesRouter.get('/:id/brief', requireUser, requireOperations, async (req, res, next) => {
  const id = idSchema.safeParse(req.params.id)
  if (!id.success) { res.status(400).json({ error: 'Invalid dispute id' }); return }
  try {
    const row = await pool.query(
      `SELECT d.reason_code AS "reasonCode", d.details, d.created_at AS "disputeAt",
              o.id AS "orderId", o.amount_kes AS "amountKes", o.order_status AS "orderStatus",
              o.created_at AS "orderAt", o.vendor_id AS "vendorId", o.buyer_id AS "buyerId"
       FROM disputes d JOIN orders o ON o.id = d.order_id WHERE d.id = $1`,
      [id.data],
    )
    if (!row.rowCount) { res.status(404).json({ error: 'Dispute not found' }); return }
    const r = row.rows[0]
    const [events, vendor, buyer] = await Promise.all([
      pool.query(`SELECT to_status AS "toStatus", created_at AS at FROM order_events WHERE order_id = $1 ORDER BY created_at`, [r.orderId]),
      pool.query(`SELECT count(*)::int AS orders, count(*) FILTER (WHERE EXISTS (SELECT 1 FROM disputes d WHERE d.order_id = o.id))::int AS disputed
                  FROM orders o WHERE o.vendor_id = $1`, [r.vendorId]),
      pool.query(`SELECT count(*)::int AS orders, count(*) FILTER (WHERE EXISTS (SELECT 1 FROM disputes d WHERE d.order_id = o.id))::int AS disputed
                  FROM orders o WHERE o.buyer_id = $1`, [r.buyerId]),
    ])
    const brief = buildBrief({
      dispute: { reasonCode: r.reasonCode, details: r.details, createdAt: new Date(r.disputeAt).toISOString() },
      order: { amountKes: r.amountKes, orderStatus: r.orderStatus, createdAt: new Date(r.orderAt).toISOString() },
      events: events.rows.map((e) => ({ toStatus: e.toStatus, at: new Date(e.at).toISOString() })),
      vendor: vendor.rows[0], buyer: buyer.rows[0],
    })
    await pool.query(`INSERT INTO ai_dispute_briefs (dispute_id, model_version, brief) VALUES ($1, $2, $3::jsonb)`,
      [id.data, brief.modelVersion, JSON.stringify(brief)])
    res.json({ ...brief, advisory: true })
  } catch (error) { next(error) }
})

const resolveSchema = z.object({
  resolution: z.enum(['vendor', 'buyer']),
  faultParty: z.enum(['vendor', 'buyer', 'courier', 'none']),
  confirmedFraud: z.boolean(),
  note: z.string().trim().min(10).max(1000),
}).strict()

// Human resolution. Updates the ledger status fields only; M-Pesa payout/refund is not wired yet.
disputesRouter.post('/:id/resolve', requireUser, requireOperations, async (req, res, next) => {
  const id = idSchema.safeParse(req.params.id)
  const body = resolveSchema.safeParse(req.body)
  if (!id.success || !body.success) {
    res.status(400).json({ error: 'Invalid resolution', ...(body.success ? {} : { details: body.error.flatten() }) })
    return
  }
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const d = await client.query<{ orderId: string }>(
      `SELECT order_id AS "orderId" FROM disputes WHERE id = $1 AND status = 'open' FOR UPDATE`, [id.data])
    if (!d.rowCount) { await client.query('ROLLBACK'); res.status(409).json({ error: 'Dispute not found or already resolved' }); return }
    const vendorWins = body.data.resolution === 'vendor'
    await client.query(
      `UPDATE disputes SET status = 'resolved', resolution = $2, fault_party = $3, confirmed_fraud = $4,
              resolution_note = $5, resolved_by = $6, resolved_at = now() WHERE id = $1`,
      [id.data, body.data.resolution, body.data.faultParty, body.data.confirmedFraud, body.data.note, req.user!.id],
    )
    await client.query(
      vendorWins
        ? `UPDATE orders SET order_status = 'completed', escrow_status = 'released', updated_at = now() WHERE id = $1`
        : `UPDATE orders SET order_status = 'cancelled', payment_status = 'refunded', escrow_status = 'refunded', updated_at = now() WHERE id = $1`,
      [d.rows[0].orderId],
    )
    await client.query(
      `INSERT INTO order_events (order_id, actor_user_id, event_type, from_status, to_status, note)
       VALUES ($1, $2, 'dispute_resolved', 'disputed', $3, $4)`,
      [d.rows[0].orderId, req.user!.id, vendorWins ? 'completed' : 'cancelled', body.data.note],
    )
    await client.query('COMMIT')
    res.json({ disputeId: id.data, resolution: body.data.resolution })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally { client.release() }
import { z } from 'zod'
import { pool } from '../db/pool.js'
import { requireRole, requireUser } from '../auth/requireUser.js'

export const disputesRouter = Router()

const createDisputeSchema = z.object({
  reason: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(2000),
  evidence: z.array(z.string().url()).max(10).default([]),
})

// Open a dispute on an order (buyer only).
disputesRouter.post('/orders/:orderId', requireUser, requireRole('buyer'), async (req, res, next) => {
  const orderId = z.string().uuid().safeParse(req.params.orderId)
  const parsed = createDisputeSchema.safeParse(req.body)
  if (!orderId.success || !parsed.success) {
    res.status(400).json({ error: 'Invalid dispute request', details: parsed.success ? undefined : parsed.error.flatten() })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const order = await client.query<{ id: string; buyerId: string; orderStatus: string }>(
      `SELECT id, buyer_id AS "buyerId", order_status AS "orderStatus"
       FROM orders WHERE id = $1 AND buyer_id = $2 FOR UPDATE`,
      [orderId.data, req.user!.id],
    )
    if (!order.rowCount) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Order not found' })
      return
    }

    // Prevent duplicate open disputes.
    const existing = await client.query(
      `SELECT 1 FROM disputes WHERE order_id = $1 AND status IN ('open', 'under_review')`,
      [orderId.data],
    )
    if (existing.rowCount) {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'An open dispute already exists for this order' })
      return
    }

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO disputes (order_id, opened_by, reason, description, evidence)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [orderId.data, req.user!.id, parsed.data.reason, parsed.data.description, JSON.stringify(parsed.data.evidence)],
    )

    // Freeze escrow.
    await client.query(
      `UPDATE escrow_holds SET status = 'frozen', frozen_at = now(), updated_at = now() WHERE order_id = $1`,
      [orderId.data],
    )
    // Cancel any pending auto-release.
    await client.query(
      `UPDATE orders SET auto_release_at = NULL, updated_at = now() WHERE id = $1`,
      [orderId.data],
    )

    await client.query(
      `INSERT INTO audit_events (actor_id, actor_role, entity_type, entity_id, action, payload)
       VALUES ($1, 'buyer', 'dispute', $2, 'dispute_opened', $3)`,
      [req.user!.id, inserted.rows[0].id, JSON.stringify({ orderId: orderId.data, reason: parsed.data.reason })],
    )

    await client.query('COMMIT')
    res.status(201).json({ disputeId: inserted.rows[0].id, status: 'open' })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

// List disputes for an order.
disputesRouter.get('/orders/:orderId', requireUser, async (req, res, next) => {
  const orderId = z.string().uuid().safeParse(req.params.orderId)
  if (!orderId.success) {
    res.status(400).json({ error: 'Invalid order ID' })
    return
  }

  try {
    const result = await pool.query(
      `SELECT id, order_id AS "orderId", opened_by AS "openedBy", reason, description, status, evidence,
              resolution_note AS "resolutionNote", resolved_by AS "resolvedBy", resolved_at AS "resolvedAt",
              created_at AS "createdAt", updated_at AS "updatedAt"
       FROM disputes WHERE order_id = $1 ORDER BY created_at DESC`,
      [orderId.data],
    )
    res.json({ disputes: result.rows })
  } catch (error) {
    next(error)
  }
})

const resolveSchema = z.object({
  resolution: z.enum(['release', 'refund']),
  note: z.string().trim().min(1).max(2000),
})

// Resolve a dispute (ops only).
disputesRouter.patch('/:id', requireUser, requireRole('operations'), async (req, res, next) => {
  const id = z.string().uuid().safeParse(req.params.id)
  const parsed = resolveSchema.safeParse(req.body)
  if (!id.success || !parsed.success) {
    res.status(400).json({ error: 'Invalid resolution request', details: parsed.success ? undefined : parsed.error.flatten() })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const dispute = await client.query<{ id: string; orderId: string; status: string }>(
      `SELECT id, order_id AS "orderId", status FROM disputes WHERE id = $1 FOR UPDATE`,
      [id.data],
    )
    if (!dispute.rowCount) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Dispute not found' })
      return
    }
    if (dispute.rows[0].status !== 'open' && dispute.rows[0].status !== 'under_review') {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'Dispute is already resolved' })
      return
    }

    const orderId = dispute.rows[0].orderId
    const newStatus = parsed.data.resolution === 'release' ? 'resolved_release' : 'resolved_refund'

    await client.query(
      `UPDATE disputes SET status = $1, resolution_note = $2, resolved_by = $3, resolved_at = now(), updated_at = now()
       WHERE id = $4`,
      [newStatus, parsed.data.note, req.user!.id, id.data],
    )

    const escrow = await client.query<{ id: string; amountKes: number }>(
      `SELECT id, amount_kes AS "amountKes" FROM escrow_holds WHERE order_id = $1 FOR UPDATE`,
      [orderId],
    )

    if (escrow.rowCount) {
      const escrowId = escrow.rows[0].id
      const amount = escrow.rows[0].amountKes

      if (parsed.data.resolution === 'release') {
        await client.query(
          `UPDATE escrow_holds SET status = 'released', released_at = now(), updated_at = now() WHERE id = $1`,
          [escrowId],
        )
        await client.query(
          `UPDATE orders SET order_status = 'completed', escrow_status = 'released', updated_at = now() WHERE id = $1`,
          [orderId],
        )
        await client.query(
          `INSERT INTO ledger_entries (order_id, entry_type, account, amount_kes, description, idempotency_key)
           VALUES ($1, 'debit', 'escrow_hold', $2, 'Dispute resolved - release to vendor', 'dispute-release-' || $1)`,
          [orderId, amount],
        )
      } else {
        await client.query(
          `UPDATE escrow_holds SET status = 'refunded', refunded_at = now(), updated_at = now() WHERE id = $1`,
          [escrowId],
        )
        await client.query(
          `UPDATE orders SET order_status = 'cancelled', escrow_status = 'refunded', payment_status = 'refunded', updated_at = now() WHERE id = $1`,
          [orderId],
        )
        await client.query(
          `INSERT INTO ledger_entries (order_id, entry_type, account, amount_kes, description, idempotency_key)
           VALUES ($1, 'credit', 'refund', $2, 'Dispute resolved - refund to buyer', 'dispute-refund-' || $1)`,
          [orderId, amount],
        )
      }
    }

    await client.query(
      `INSERT INTO audit_events (actor_id, actor_role, entity_type, entity_id, action, payload)
       VALUES ($1, 'operations', 'dispute', $2, $3, $4)`,
      [req.user!.id, id.data, `dispute_${parsed.data.resolution}`, JSON.stringify({ orderId, note: parsed.data.note })],
    )

    await client.query('COMMIT')
    res.json({ disputeId: id.data, status: newStatus })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})
