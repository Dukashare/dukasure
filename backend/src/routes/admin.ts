import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db/pool.js'
import { requireRole, requireUser } from '../auth/requireUser.js'

export const adminRouter = Router()

// Vendor verification queue.
adminRouter.get('/vendors', requireUser, requireRole('operations'), async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, owner_user_id AS "ownerUserId", display_name AS "displayName", city, status,
              verification_note AS "verificationNote", created_at AS "createdAt"
       FROM vendors ORDER BY created_at DESC`,
    )
    res.json({ vendors: result.rows })
  } catch (error) {
    next(error)
  }
})

// Approve or reject a vendor.
adminRouter.patch('/vendors/:id/verify', requireUser, requireRole('operations'), async (req, res, next) => {
  const id = z.string().uuid().safeParse(req.params.id)
  const parsed = z.object({ status: z.enum(['verified', 'rejected']), note: z.string().max(1000).optional() }).safeParse(req.body)
  if (!id.success || !parsed.success) {
    res.status(400).json({ error: 'Invalid request', details: parsed.success ? undefined : parsed.error.flatten() })
    return
  }

  try {
    const result = await pool.query<{ id: string; status: string }>(
      `UPDATE vendors SET status = $1, verification_note = COALESCE($2, verification_note), updated_at = now()
       WHERE id = $3 RETURNING id, status`,
      [parsed.data.status, parsed.data.note ?? null, id.data],
    )
    if (!result.rowCount) {
      res.status(404).json({ error: 'Vendor not found' })
      return
    }
    await pool.query(
      `INSERT INTO audit_events (actor_id, actor_role, entity_type, entity_id, action, payload)
       VALUES ($1, 'operations', 'vendor', $2, $3, $4)`,
      [req.user!.id, id.data, `vendor_${parsed.data.status}`, JSON.stringify({ note: parsed.data.note })],
    )
    res.json({ vendorId: result.rows[0].id, status: result.rows[0].status })
  } catch (error) {
    next(error)
  }
})

// Listing moderation queue.
adminRouter.get('/listings', requireUser, requireRole('operations'), async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT p.id, p.vendor_id AS "vendorId", p.category, p.name, p.price_kes AS "priceKes",
              p.stock, p.status, p.created_at AS "createdAt", v.display_name AS "vendorName"
       FROM products p JOIN vendors v ON v.id = p.vendor_id
       ORDER BY p.created_at DESC`,
    )
    res.json({ listings: result.rows })
  } catch (error) {
    next(error)
  }
})

// Approve or reject a listing.
adminRouter.patch('/listings/:id/moderate', requireUser, requireRole('operations'), async (req, res, next) => {
  const id = z.string().uuid().safeParse(req.params.id)
  const parsed = z.object({ status: z.enum(['approved', 'rejected', 'archived']) }).safeParse(req.body)
  if (!id.success || !parsed.success) {
    res.status(400).json({ error: 'Invalid request', details: parsed.success ? undefined : parsed.error.flatten() })
    return
  }

  try {
    const result = await pool.query<{ id: string; status: string }>(
      `UPDATE products SET status = $1, updated_at = now() WHERE id = $2 RETURNING id, status`,
      [parsed.data.status, id.data],
    )
    if (!result.rowCount) {
      res.status(404).json({ error: 'Listing not found' })
      return
    }
    await pool.query(
      `INSERT INTO audit_events (actor_id, actor_role, entity_type, entity_id, action, payload)
       VALUES ($1, 'operations', 'product', $2, $3, $4)`,
      [req.user!.id, id.data, `listing_${parsed.data.status}`, JSON.stringify({})],
    )
    res.json({ listingId: result.rows[0].id, status: result.rows[0].status })
  } catch (error) {
    next(error)
  }
})

// Transaction monitoring.
adminRouter.get('/transactions', requireUser, requireRole('operations'), async (_req, res, next) => {
  try {
    const payments = await pool.query(
      `SELECT p.id, p.order_id AS "orderId", p.amount_kes AS "amountKes", p.status, p.provider_reference AS "providerReference",
              p.created_at AS "createdAt", p.confirmed_at AS "confirmedAt"
       FROM payments p ORDER BY p.created_at DESC LIMIT 100`,
    )
    const escrows = await pool.query(
      `SELECT eh.id, eh.order_id AS "orderId", eh.amount_kes AS "amountKes", eh.status, eh.held_at AS "heldAt",
              eh.released_at AS "releasedAt", eh.refunded_at AS "refundedAt"
       FROM escrow_holds eh ORDER BY eh.created_at DESC LIMIT 100`,
    )
    res.json({ payments: payments.rows, escrows: escrows.rows })
  } catch (error) {
    next(error)
  }
})

// Audit log.
adminRouter.get('/audit', requireUser, requireRole('operations'), async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT * FROM (
         SELECT id, actor_id AS "actorId", actor_role AS "actorRole", entity_type AS "entityType",
                entity_id AS "entityId", action, payload, created_at AS "createdAt"
         FROM audit_events
         UNION ALL
         SELECT ga.id, ga.actor_user_id AS "actorId", u.role AS "actorRole",
                'product_grade'::text AS "entityType", COALESCE(ga.product_grade_id, ga.product_id) AS "entityId",
                ga.action, ga.payload, ga.created_at AS "createdAt"
         FROM product_grade_audit_events ga JOIN users u ON u.id = ga.actor_user_id
       ) events ORDER BY "createdAt" DESC LIMIT 200`,
    )
    res.json({ events: result.rows })
  } catch (error) {
    next(error)
  }
})
