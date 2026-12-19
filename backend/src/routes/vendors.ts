import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db/pool.js'
import { requireRole, requireUser } from '../auth/requireUser.js'
import { gradeConfigurationSchema } from '../lib/productGrading.js'

export const vendorsRouter = Router()

// Create or update vendor profile.
const vendorProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(120),
  bio: z.object({ en: z.string().max(500), sw: z.string().max(500) }).optional(),
})

vendorsRouter.post('/profile', requireUser, requireRole('vendor'), async (req, res, next) => {
  const parsed = vendorProfileSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile', details: parsed.error.flatten() })
    return
  }

  try {
    const result = await pool.query<{ id: string }>(
      `INSERT INTO vendors (owner_user_id, display_name, city, bio)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (owner_user_id) DO UPDATE
         SET display_name = EXCLUDED.display_name, city = EXCLUDED.city, bio = COALESCE(EXCLUDED.bio, vendors.bio), updated_at = now()
       RETURNING id`,
      [req.user!.id, parsed.data.displayName, parsed.data.city, JSON.stringify(parsed.data.bio ?? { en: '', sw: '' })],
    )
    res.status(201).json({ vendorId: result.rows[0].id })
  } catch (error) {
    next(error)
  }
})

// Get own vendor profile.
vendorsRouter.get('/me', requireUser, requireRole('vendor'), async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, owner_user_id AS "ownerUserId", display_name AS "displayName", city, bio, status,
              verification_note AS "verificationNote", created_at AS "createdAt"
       FROM vendors WHERE owner_user_id = $1`,
      [req.user!.id],
    )
    if (!result.rowCount) {
      res.json({ vendor: null })
      return
    }
    res.json({ vendor: result.rows[0] })
  } catch (error) {
    next(error)
  }
})

// Submit KYC (vendor).
vendorsRouter.post('/kyc', requireUser, requireRole('vendor'), async (req, res, next) => {
  const schema = z.object({ note: z.string().trim().min(1).max(1000) })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid KYC submission', details: parsed.error.flatten() })
    return
  }

  try {
    const result = await pool.query(
      `UPDATE vendors SET status = 'pending', verification_note = $1, updated_at = now()
       WHERE owner_user_id = $2 RETURNING id, status`,
      [parsed.data.note, req.user!.id],
    )
    if (!result.rowCount) {
      res.status(404).json({ error: 'Vendor profile not found' })
      return
    }
    await pool.query(
      `INSERT INTO audit_events (actor_id, actor_role, entity_type, entity_id, action, payload)
       VALUES ($1, 'vendor', 'vendor', $2, 'kyc_submitted', $3)`,
      [req.user!.id, result.rows[0].id, JSON.stringify({ note: parsed.data.note })],
    )
    res.json({ vendorId: result.rows[0].id, status: result.rows[0].status })
  } catch (error) {
    next(error)
  }
})

// List vendor's products.
vendorsRouter.get('/products', requireUser, requireRole('vendor'), async (req, res, next) => {
  try {
    const vendor = await pool.query<{ id: string }>(
      `SELECT id FROM vendors WHERE owner_user_id = $1`,
      [req.user!.id],
    )
    if (!vendor.rowCount) {
      res.status(404).json({ error: 'Vendor profile not found' })
      return
    }
    const result = await pool.query(
      `SELECT id, vendor_id AS "vendorId", category, name, description, price_kes AS "priceKes",
              stock, image_url AS "imageUrl", status, grading_enabled AS "gradingEnabled",
              COALESCE((
                SELECT json_agg(json_build_object(
                  'id', g.id, 'code', g.grade_code, 'name', g.grade_name,
                  'description', g.description, 'priceKes', g.price_kes,
                  'stock', g.stock, 'minimumOrderQuantity', g.minimum_order_quantity,
                  'conditionDetails', g.condition_details, 'includedItems', g.included_items,
                  'warrantyDetails', g.warranty_details, 'returnConditions', g.return_conditions,
                  'images', g.images, 'evidenceReference', g.evidence_reference,
                  'status', g.status, 'moderationNote', g.moderation_note
                ) ORDER BY g.created_at)
                FROM product_grades g WHERE g.product_id = products.id
              ), '[]'::json) AS "qualityGrades",
              created_at AS "createdAt", updated_at AS "updatedAt"
       FROM products WHERE vendor_id = $1 ORDER BY created_at DESC`,
      [vendor.rows[0].id],
    )
    res.json({ products: result.rows })
  } catch (error) {
    next(error)
  }
})

// Create a product (vendor).
const productSchema = z.object({
  category: z.string().trim().min(1).max(60),
  name: z.object({ en: z.string().min(1).max(200), sw: z.string().min(1).max(200) }),
  description: z.object({ en: z.string().max(2000), sw: z.string().max(2000) }).optional(),
  priceKes: z.number().int().positive(),
  stock: z.number().int().nonnegative(),
  imageUrl: z.string().url().optional(),
})

vendorsRouter.post('/products', requireUser, requireRole('vendor'), async (req, res, next) => {
  const parsed = productSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product', details: parsed.error.flatten() })
    return
  }

  try {
    const vendor = await pool.query<{ id: string; status: string }>(
      `SELECT id, status FROM vendors WHERE owner_user_id = $1`,
      [req.user!.id],
    )
    if (!vendor.rowCount) {
      res.status(404).json({ error: 'Vendor profile not found' })
      return
    }
    if (vendor.rows[0].status !== 'verified') {
      res.status(403).json({ error: 'Vendor must be verified to list products' })
      return
    }

    const result = await pool.query<{ id: string }>(
      `INSERT INTO products (vendor_id, category, name, description, price_kes, stock, image_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
       RETURNING id`,
      [
        vendor.rows[0].id,
        parsed.data.category,
        JSON.stringify(parsed.data.name),
        JSON.stringify(parsed.data.description ?? { en: '', sw: '' }),
        parsed.data.priceKes,
        parsed.data.stock,
        parsed.data.imageUrl ?? null,
      ],
    )
    res.status(201).json({ productId: result.rows[0].id, status: 'pending' })
  } catch (error) {
    next(error)
  }
})

// Update product (vendor).
vendorsRouter.patch('/products/:id', requireUser, requireRole('vendor'), async (req, res, next) => {
  const id = z.string().uuid().safeParse(req.params.id)
  const parsed = productSchema.partial().safeParse(req.body)
  if (!id.success || !parsed.success) {
    res.status(400).json({ error: 'Invalid update', details: parsed.success ? undefined : parsed.error.flatten() })
    return
  }

  try {
    const vendor = await pool.query<{ id: string }>(
      `SELECT id FROM vendors WHERE owner_user_id = $1`,
      [req.user!.id],
    )
    if (!vendor.rowCount) {
      res.status(404).json({ error: 'Vendor profile not found' })
      return
    }

    const fields: string[] = []
    const values: unknown[] = []
    let idx = 1
    const d = parsed.data
    if (d.category !== undefined) { fields.push(`category = $${idx++}`); values.push(d.category) }
    if (d.name !== undefined) { fields.push(`name = $${idx++}`); values.push(JSON.stringify(d.name)) }
    if (d.description !== undefined) { fields.push(`description = $${idx++}`); values.push(JSON.stringify(d.description)) }
    if (d.priceKes !== undefined) { fields.push(`price_kes = $${idx++}`); values.push(d.priceKes) }
    if (d.stock !== undefined) { fields.push(`stock = CASE WHEN grading_enabled THEN 0 ELSE $${idx++} END`); values.push(d.stock) }
    if (d.imageUrl !== undefined) { fields.push(`image_url = $${idx++}`); values.push(d.imageUrl) }

    if (fields.length === 0) {
      res.status(400).json({ error: 'No fields to update' })
      return
    }

    values.push(id.data, vendor.rows[0].id)
    const result = await pool.query(
      `UPDATE products SET ${fields.join(', ')}, updated_at = now()
       WHERE id = $${idx} AND vendor_id = $${idx + 1}
       RETURNING id`,
      values,
    )
    if (!result.rowCount) {
      res.status(404).json({ error: 'Product not found' })
      return
    }
    res.json({ productId: result.rows[0].id })
  } catch (error) {
    next(error)
  }
})

// Grade configuration is owned by the vendor and changes return to operations moderation.
vendorsRouter.put('/products/:id/grades', requireUser, requireRole('vendor'), async (req, res, next) => {
  const id = z.string().uuid().safeParse(req.params.id)
  const parsed = gradeConfigurationSchema.safeParse(req.body)
  if (!id.success || !parsed.success) {
    res.status(400).json({ error: 'Invalid grade configuration', ...(parsed.success ? {} : { details: parsed.error.flatten() }) })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const product = await client.query<{ id: string; gradingEnabled: boolean; legacyStock: number }>(
      `SELECT p.id, p.grading_enabled AS "gradingEnabled", p.stock AS "legacyStock"
       FROM products p JOIN vendors v ON v.id = p.vendor_id
       WHERE p.id = $1 AND v.owner_user_id = $2 FOR UPDATE OF p`,
      [id.data, req.user!.id],
    )
    if (!product.rowCount) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Product not found' })
      return
    }

    const current = await client.query<{
      id: string; gradeCode: string; gradeName: string; priceKes: number; stock: number;
      minimumOrderQuantity: number; status: string
    }>(
      `SELECT id, grade_code AS "gradeCode", grade_name AS "gradeName", price_kes AS "priceKes",
              stock, minimum_order_quantity AS "minimumOrderQuantity", status
       FROM product_grades WHERE product_id = $1 FOR UPDATE`,
      [id.data],
    )
    const incomingCodes = parsed.data.grades.map((grade) => grade.code)
    for (const grade of parsed.data.grades) {
      const previous = current.rows.find((row) => row.gradeCode === grade.code)
      const saved = await client.query<{ id: string }>(
        `INSERT INTO product_grades (
           product_id, grade_code, grade_name, description, price_kes, stock,
           minimum_order_quantity, condition_details, included_items,
           warranty_details, return_conditions, images, evidence_reference, status, moderation_note
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pending', NULL)
         ON CONFLICT (product_id, grade_code) DO UPDATE SET
           grade_name = EXCLUDED.grade_name, description = EXCLUDED.description,
           price_kes = EXCLUDED.price_kes, stock = EXCLUDED.stock,
           minimum_order_quantity = EXCLUDED.minimum_order_quantity,
           condition_details = EXCLUDED.condition_details, included_items = EXCLUDED.included_items,
           warranty_details = EXCLUDED.warranty_details, return_conditions = EXCLUDED.return_conditions,
           images = EXCLUDED.images, evidence_reference = EXCLUDED.evidence_reference,
           status = 'pending', moderation_note = NULL, updated_at = now()
         RETURNING id`,
        [id.data, grade.code, grade.name, JSON.stringify(grade.description), grade.priceKes,
          grade.stock, grade.minimumOrderQuantity, JSON.stringify(grade.conditionDetails),
          JSON.stringify(grade.includedItems), JSON.stringify(grade.warrantyDetails),
          JSON.stringify(grade.returnConditions), JSON.stringify(grade.images), grade.evidenceReference ?? null],
      )
      await client.query(
        `INSERT INTO product_grade_audit_events (product_id, product_grade_id, actor_user_id, action, payload)
         VALUES ($1, $2, $3, $4, $5)`,
        [id.data, saved.rows[0].id, req.user!.id, previous ? 'grade_updated' : 'grade_created',
          JSON.stringify({
            code: grade.code,
            previous: previous ? { name: previous.gradeName, priceKes: previous.priceKes, stock: previous.stock, minimumOrderQuantity: previous.minimumOrderQuantity, status: previous.status } : null,
            next: { name: grade.name, priceKes: grade.priceKes, stock: grade.stock, minimumOrderQuantity: grade.minimumOrderQuantity, status: 'pending' },
          })],
      )
    }

    const archived = await client.query<{ id: string }>(
      `UPDATE product_grades SET status = 'archived', updated_at = now()
       WHERE product_id = $1 AND NOT (grade_code = ANY($2::text[])) AND status <> 'archived'
       RETURNING id`,
      [id.data, incomingCodes],
    )
    for (const grade of archived.rows) {
      await client.query(
        `INSERT INTO product_grade_audit_events (product_id, product_grade_id, actor_user_id, action, payload)
         VALUES ($1, $2, $3, 'grade_deactivated', '{}'::jsonb)`,
        [id.data, grade.id, req.user!.id],
      )
    }

    await client.query(
      `UPDATE products SET grading_enabled = $2,
         stock = CASE WHEN $2 THEN 0 ELSE stock END, updated_at = now()
       WHERE id = $1`,
      [id.data, parsed.data.enabled],
    )
    if (product.rows[0].gradingEnabled !== parsed.data.enabled) {
      await client.query(
        `INSERT INTO product_grade_audit_events (product_id, actor_user_id, action, payload)
         VALUES ($1, $2, $3, $4)`,
        [id.data, req.user!.id, parsed.data.enabled ? 'grading_enabled' : 'grading_disabled',
          JSON.stringify({ enabled: parsed.data.enabled, legacyStock: product.rows[0].legacyStock })],
      )
    }
    await client.query('COMMIT')
    res.json({ productId: id.data, gradingEnabled: parsed.data.enabled, status: 'pending_review' })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

// Vendor orders (orders containing vendor's products).
vendorsRouter.get('/orders', requireUser, requireRole('vendor'), async (req, res, next) => {
  try {
    const vendor = await pool.query<{ id: string }>(
      `SELECT id FROM vendors WHERE owner_user_id = $1`,
      [req.user!.id],
    )
    if (!vendor.rowCount) {
      res.status(404).json({ error: 'Vendor profile not found' })
      return
    }
    const result = await pool.query(
      `SELECT o.id, o.buyer_id AS "buyerId", o.amount_kes AS "amountKes", o.delivery_kes AS "deliveryKes",
              o.order_status AS "orderStatus", o.payment_status AS "paymentStatus", o.escrow_status AS "escrowStatus",
              o.created_at AS "createdAt"
       FROM orders o WHERE o.vendor_id = $1 ORDER BY o.created_at DESC`,
      [vendor.rows[0].id],
    )
    res.json({ orders: result.rows })
  } catch (error) {
    next(error)
  }
})

// Vendor earnings summary.
vendorsRouter.get('/earnings', requireUser, requireRole('vendor'), async (req, res, next) => {
  try {
    const vendor = await pool.query<{ id: string }>(
      `SELECT id FROM vendors WHERE owner_user_id = $1`,
      [req.user!.id],
    )
    if (!vendor.rowCount) {
      res.status(404).json({ error: 'Vendor profile not found' })
      return
    }
    const vendorId = vendor.rows[0].id

    const held = await pool.query<{ total: string }>(
      `SELECT COALESCE(SUM(eh.amount_kes), 0) AS total FROM escrow_holds eh
       JOIN orders o ON o.id = eh.order_id WHERE o.vendor_id = $1 AND eh.status = 'held'`,
      [vendorId],
    )
    const released = await pool.query<{ total: string }>(
      `SELECT COALESCE(SUM(eh.amount_kes), 0) AS total FROM escrow_holds eh
       JOIN orders o ON o.id = eh.order_id WHERE o.vendor_id = $1 AND eh.status = 'released'`,
      [vendorId],
    )
    const refunded = await pool.query<{ total: string }>(
      `SELECT COALESCE(SUM(eh.amount_kes), 0) AS total FROM escrow_holds eh
       JOIN orders o ON o.id = eh.order_id WHERE o.vendor_id = $1 AND eh.status = 'refunded'`,
      [vendorId],
    )

    res.json({
      heldKes: Number(held.rows[0].total),
      releasedKes: Number(released.rows[0].total),
      refundedKes: Number(refunded.rows[0].total),
    })
  } catch (error) {
    next(error)
  }
})
