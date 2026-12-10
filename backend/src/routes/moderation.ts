import { Router } from 'express'
import type { NextFunction, Request, Response } from 'express'
import { z } from 'zod'
import { pool } from '../db/pool.js'
import { requireUser } from '../auth/requireUser.js'
import { checkListing, type ListingInput, type PeerListing } from '../ai/listingCheck.js'

export const moderationRouter = Router()

function requireOperations(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'operations') {
    res.status(403).json({ error: 'Operations access required' })
    return
  }
  next()
}

const idSchema = z.string().uuid()
const LISTING_SQL = `SELECT id, vendor_id AS "vendorId", category, price_kes AS "priceKes",
  name, description, image_url AS "imageUrl" FROM products`

// Advisory pre-check. Saves the result; does not change the listing.
moderationRouter.post('/listings/:productId/check', requireUser, requireOperations, async (req, res, next) => {
  const id = idSchema.safeParse(req.params.productId)
  if (!id.success) { res.status(400).json({ error: 'Invalid product id' }); return }
  try {
    const listing = await pool.query<ListingInput>(`${LISTING_SQL} WHERE id = $1`, [id.data])
    if (!listing.rowCount) { res.status(404).json({ error: 'Listing not found' }); return }
    const peers = await pool.query<PeerListing>(
      `${LISTING_SQL} WHERE category = $1 AND id <> $2 AND status IN ('approved', 'pending') ORDER BY created_at DESC LIMIT 500`,
      [listing.rows[0].category, id.data],
    )
    const result = checkListing(listing.rows[0], peers.rows)
    const saved = await pool.query<{ id: string }>(
      `INSERT INTO ai_listing_checks (product_id, model_version, risk_score, flags)
       VALUES ($1, $2, $3, $4::jsonb) RETURNING id`,
      [id.data, result.modelVersion, result.riskScore, JSON.stringify(result.flags)],
    )
    res.json({ checkId: saved.rows[0].id, ...result, advisory: true })
  } catch (error) { next(error) }
})

const decisionSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  reasonCode: z.enum(['ok', 'duplicate', 'prohibited_item', 'counterfeit_suspected', 'misleading_price',
    'poor_quality_listing', 'contact_info_in_listing', 'other']),
  note: z.string().trim().max(500).default(''),
  aiCheckId: z.string().uuid().optional(),
}).strict().refine((d) => d.decision === 'approved' || d.reasonCode !== 'ok', { message: 'A rejection needs a real reason code' })

// Human decision: updates the listing and records a labelled event.
moderationRouter.post('/listings/:productId/decision', requireUser, requireOperations, async (req, res, next) => {
  const id = idSchema.safeParse(req.params.productId)
  const body = decisionSchema.safeParse(req.body)
  if (!id.success || !body.success) {
    res.status(400).json({ error: 'Invalid decision', ...(body.success ? {} : { details: body.error.flatten() }) })
    return
  }
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const updated = await client.query(
      `UPDATE products SET status = $2, updated_at = now() WHERE id = $1 AND status = 'pending' RETURNING id`,
      [id.data, body.data.decision],
    )
    if (!updated.rowCount) {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'Listing not found or no longer pending' })
      return
    }
    await client.query(
      `INSERT INTO moderation_events (product_id, actor_user_id, decision, reason_code, note, ai_check_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id.data, req.user!.id, body.data.decision, body.data.reasonCode, body.data.note, body.data.aiCheckId ?? null],
    )
    await client.query('COMMIT')
    res.json({ productId: id.data, status: body.data.decision })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally { client.release() }
})
