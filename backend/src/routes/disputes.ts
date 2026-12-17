import { Router } from 'express'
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

    const order = await client.query<{ id: string; orderStatus: string; paymentStatus: string }>(
      `SELECT id, order_status AS "orderStatus", payment_status AS "paymentStatus"
       FROM orders WHERE id = $1 AND buyer_id = $2 FOR UPDATE`,
      [orderId.data, req.user!.id],
    )
    if (!order.rowCount) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Order not found' })
      return
    }
    if (!['placed', 'preparing', 'out_for_delivery', 'delivered'].includes(order.rows[0].orderStatus)
      || order.rows[0].paymentStatus !== 'confirmed') {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'A dispute can only be opened for an active order with confirmed payment' })
      return
    }

    const escrow = await client.query<{ status: string }>(
      `SELECT status FROM escrow_holds WHERE order_id = $1 FOR UPDATE`,
      [orderId.data],
    )
    if (!escrow.rowCount || escrow.rows[0].status !== 'held') {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'This order does not have an active escrow hold to protect' })
      return
    }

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

    await client.query(
      `UPDATE escrow_holds SET status = 'frozen', frozen_at = now(), updated_at = now() WHERE order_id = $1`,
      [orderId.data],
    )
    await client.query(
      `UPDATE orders SET order_status = 'disputed', auto_release_at = NULL, updated_at = now() WHERE id = $1`,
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
    const access = await pool.query(
      `SELECT 1
       FROM orders o
       LEFT JOIN vendors v ON v.id = o.vendor_id
       WHERE o.id = $1
         AND (o.buyer_id = $2 OR v.owner_user_id = $2 OR $3 = 'operations')`,
      [orderId.data, req.user!.id, req.user!.role],
    )
    if (!access.rowCount) {
      res.status(404).json({ error: 'Order not found' })
      return
    }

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

disputesRouter.patch('/:id', requireUser, requireRole('operations'), (_req, res) => {
  res.status(503).json({ error: 'Dispute resolution is unavailable until provider-confirmed refunds and vendor payouts are implemented.' })
})