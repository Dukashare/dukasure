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

moderationRouter.get('/product-grades', requireUser, requireOperations, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT g.id, g.product_id AS "productId", g.grade_code AS code, g.grade_name AS name,
              g.description, g.price_kes AS "priceKes", g.stock,
              g.minimum_order_quantity AS "minimumOrderQuantity", g.condition_details AS "conditionDetails",
              g.included_items AS "includedItems", g.warranty_details AS "warrantyDetails",
              g.return_conditions AS "returnConditions", g.images,
              g.evidence_reference AS "evidenceReference", g.status,
              g.moderation_note AS "moderationNote", p.name AS "productName",
              p.category, v.display_name AS "vendorName"
       FROM product_grades g JOIN products p ON p.id = g.product_id
       JOIN vendors v ON v.id = p.vendor_id
       WHERE g.status = 'pending'
       ORDER BY g.created_at ASC`,
    )
    res.json({ grades: result.rows })
  } catch (error) { next(error) }
})

const gradeDecisionSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(500).default(''),
}).strict().refine((value) => value.note.length >= 8, {
  message: 'A moderation decision needs a note of at least 8 characters.',
})

moderationRouter.patch('/product-grades/:gradeId', requireUser, requireOperations, async (req, res, next) => {
  const id = idSchema.safeParse(req.params.gradeId)
  const parsed = gradeDecisionSchema.safeParse(req.body)
  if (!id.success || !parsed.success) {
    res.status(400).json({ error: 'Invalid grade decision', ...(parsed.success ? {} : { details: parsed.error.flatten() }) })
    return
  }
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const product = await client.query<{ id: string }>(
      `SELECT p.id FROM products p JOIN product_grades g ON g.product_id = p.id
       WHERE g.id = $1 FOR UPDATE OF p`,
      [id.data],
    )
    if (!product.rowCount) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Grade not found' })
      return
    }
    const grade = await client.query<{ id: string; productId: string; code: string }>(
      `UPDATE product_grades SET status = $2, moderation_note = $3, updated_at = now()
       WHERE id = $1 AND status = 'pending'
       RETURNING id, product_id AS "productId", grade_code AS code`,
      [id.data, parsed.data.decision, parsed.data.note],
    )
    if (!grade.rowCount) {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'Grade not found or no longer pending' })
      return
    }
    await client.query(
      `INSERT INTO product_grade_audit_events (product_id, product_grade_id, actor_user_id, action, payload)
       VALUES ($1, $2, $3, $4, $5)`,
      [grade.rows[0].productId, grade.rows[0].id, req.user!.id,
        parsed.data.decision === 'approved' ? 'grade_approved' : 'grade_rejected',
        JSON.stringify({ code: grade.rows[0].code, note: parsed.data.note })],
    )
    await client.query('COMMIT')
    res.json({ gradeId: grade.rows[0].id, status: parsed.data.decision })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally { client.release() }
})

moderationRouter.get('/product-grade-policies', requireUser, requireOperations, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, code, name, definition, status, updated_at AS "updatedAt"
       FROM product_grade_policies ORDER BY status, name`,
    )
    res.json({ policies: result.rows })
  } catch (error) { next(error) }
})

const gradePolicySchema = z.object({
  name: z.string().trim().min(1).max(100),
  definition: z.object({ en: z.string().trim().min(1).max(2000), sw: z.string().trim().max(2000) }).strict(),
  status: z.enum(['active', 'archived']),
}).strict()

moderationRouter.put('/product-grade-policies/:code', requireUser, requireOperations, async (req, res, next) => {
  const code = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9_-]{0,39}$/).safeParse(req.params.code)
  const parsed = gradePolicySchema.safeParse(req.body)
  if (!code.success || !parsed.success) {
    res.status(400).json({ error: 'Invalid grading policy', ...(parsed.success ? {} : { details: parsed.error.flatten() }) })
    return
  }
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const saved = await client.query<{ id: string }>(
      `INSERT INTO product_grade_policies (code, name, definition, status, created_by, updated_by)
       VALUES ($1, $2, $3, $4, $5, $5)
       ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, definition = EXCLUDED.definition,
         status = EXCLUDED.status, updated_by = EXCLUDED.updated_by, updated_at = now()
       RETURNING id`,
      [code.data, parsed.data.name, JSON.stringify(parsed.data.definition), parsed.data.status, req.user!.id],
    )
    await client.query(
      `INSERT INTO audit_events (actor_id, actor_role, entity_type, entity_id, action, payload)
       VALUES ($1, 'operations', 'product_grade_policy', $2, 'grading_policy_updated', $3)`,
      [req.user!.id, saved.rows[0].id, JSON.stringify({ code: code.data, name: parsed.data.name, status: parsed.data.status })],
    )
    await client.query('COMMIT')
    res.json({ policyId: saved.rows[0].id, code: code.data, status: parsed.data.status })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally { client.release() }
})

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
