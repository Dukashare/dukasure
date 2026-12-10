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
