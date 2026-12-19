import { Router } from 'express'
import { z } from 'zod'
import { config } from '../config.js'
import { pool } from '../db/pool.js'

const querySchema = z.object({
  category: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

export const productsRouter = Router()

productsRouter.get('/', async (req, res, next) => {
  const query = querySchema.safeParse(req.query)
  if (!query.success) {
    res.status(400).json({ error: 'Invalid product query', details: query.error.flatten() })
    return
  }

  try {
    const result = await pool.query(
      `SELECT p.id, p.vendor_id AS "vendorId", p.category, p.name, p.description,
              p.price_kes AS "priceKes", p.stock, p.image_url AS "imageUrl",
              p.grading_enabled AS "gradingEnabled",
              COALESCE((
                SELECT json_agg(json_build_object(
                  'id', g.id, 'code', g.grade_code, 'name', g.grade_name,
                  'description', g.description, 'priceKes', g.price_kes,
                  'stock', g.stock, 'minimumOrderQuantity', g.minimum_order_quantity,
                  'conditionDetails', g.condition_details, 'includedItems', g.included_items,
                  'warrantyDetails', g.warranty_details, 'returnConditions', g.return_conditions,
                  'images', g.images
                ) ORDER BY g.price_kes, g.grade_name)
                FROM product_grades g
                WHERE g.product_id = p.id AND g.status = 'approved' AND g.stock > 0
              ), '[]'::json) AS "qualityGrades",
              v.display_name AS "vendorName", v.city AS "vendorCity",
              v.bio AS "vendorBio", v.status AS "vendorStatus",
              v.created_at AS "vendorCreatedAt"
       FROM products p
       JOIN vendors v ON v.id = p.vendor_id
       WHERE p.status = 'approved'
         AND v.status = 'verified'
         AND ($1::text IS NULL OR p.category = $1)
       ORDER BY p.created_at DESC
       LIMIT $2`,
      [query.data.category ?? null, query.data.limit],
    )
    res.json({ products: result.rows, deliveryKes: config.DELIVERY_FEE_KES })
  } catch (error) {
    next(error)
  }
})
