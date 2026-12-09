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
})
