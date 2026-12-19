import { createHash } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { config } from '../config.js'
import { pool } from '../db/pool.js'
import { requireRole, requireUser } from '../auth/requireUser.js'
import { validateGradeCheckout } from '../lib/productGrading.js'

export const ordersRouter = Router()

const createOrderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().uuid(),
    gradeId: z.string().uuid().optional(),
    quantity: z.number().int().min(1).max(100),
  })).min(1).max(50),
  address: z.object({
    name: z.string().trim().min(1).max(120),
    phone: z.string().trim().min(7).max(24),
    area: z.string().trim().min(1).max(120),
    line: z.string().trim().min(1).max(240),
    city: z.string().trim().min(1).max(120),
  }),
}).strict()

ordersRouter.post('/:id/delivery-otp', requireUser, requireRole('vendor', 'operations'), (_req, res) => {
  res.status(503).json({ error: 'Delivery confirmation is unavailable until a buyer-only OTP delivery provider is configured.' })
})

// Buyer confirms delivery with OTP.
ordersRouter.post('/:id/confirm-delivery', requireUser, requireRole('buyer'), (_req, res) => {
  res.status(503).json({ error: 'Delivery confirmation is unavailable until a buyer-only OTP delivery provider is configured.' })
})

// Process auto-releases (admin/ops or cron).
ordersRouter.post('/process-auto-releases', requireUser, requireRole('operations'), (_req, res) => {
  res.status(503).json({ error: 'Escrow release is unavailable until a real vendor payout integration and reconciliation worker are configured.' })
})

ordersRouter.get('/', requireUser, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT o.id, o.vendor_id AS "vendorId", o.amount_kes AS "amountKes",
              o.delivery_kes AS "deliveryKes", o.delivery_address AS address,
              o.order_status AS "orderStatus", o.payment_status AS "paymentStatus",
              o.escrow_status AS "escrowStatus", o.created_at AS "createdAt",
              COALESCE((
                SELECT json_agg(json_build_object(
                  'productId', oi.product_id,
                  'gradeId', oi.product_grade_id,
                  'gradeName', oi.product_grade_name_snapshot,
                  'quantity', oi.quantity,
                  'unitKes', oi.unit_price_kes
                ) ORDER BY oi.id)
                FROM order_items oi WHERE oi.order_id = o.id
              ), '[]'::json) AS lines
       FROM orders o
       WHERE o.buyer_id = $1
       ORDER BY o.created_at DESC`,
      [req.user!.id],
    )
    res.json({ orders: result.rows })
  } catch (error) {
    next(error)
  }
})

ordersRouter.post('/', requireUser, async (req, res, next) => {
  if (req.user?.role !== 'buyer') {
    res.status(403).json({ error: 'Only buyer accounts can create orders' })
    return
  }

  const parsed = createOrderSchema.safeParse(req.body)
  const idempotencyKey = req.header('idempotency-key')
  if (!parsed.success || !idempotencyKey || idempotencyKey.length > 128) {
    res.status(400).json({
      error: 'Invalid order request',
      ...(parsed.success ? {} : { details: parsed.error.flatten() }),
      ...(!idempotencyKey || idempotencyKey.length > 128
        ? { idempotencyKey: 'A key of at most 128 characters is required' }
        : {}),
    })
    return
  }

  const items = [...parsed.data.items]
    .sort((a, b) => a.productId.localeCompare(b.productId) || (a.gradeId ?? '').localeCompare(b.gradeId ?? ''))
  const lineKeys = items.map((item) => `${item.productId}:${item.gradeId ?? 'base'}`)
  if (new Set(lineKeys).size !== items.length) {
    res.status(400).json({ error: 'Each product grade may only appear once per order' })
    return
  }

  const requestHash = createHash('sha256')
    .update(JSON.stringify({ items, address: parsed.data.address }))
    .digest('hex')

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))', [req.user.id, idempotencyKey])

    const previous = await client.query<{
      id: string
      requestHash: string
      amountKes: number
      deliveryKes: number
    }>(
      `SELECT id, request_hash AS "requestHash",
              amount_kes AS "amountKes", delivery_kes AS "deliveryKes"
       FROM orders WHERE buyer_id = $1 AND idempotency_key = $2`,
      [req.user.id, idempotencyKey],
    )
    if (previous.rowCount) {
      await client.query('COMMIT')
      if (previous.rows[0].requestHash !== requestHash) {
        res.status(409).json({ error: 'Idempotency key was already used for a different order' })
        return
      }
      res.status(200).json({
        orderId: previous.rows[0].id,
        amountKes: previous.rows[0].amountKes,
        deliveryKes: previous.rows[0].deliveryKes,
        reused: true,
      })
      return
    }

    const products = await client.query<{
      id: string
      vendorId: string
      priceKes: number
      stock: number
      gradingEnabled: boolean
    }>(
      `SELECT p.id, p.vendor_id AS "vendorId", p.price_kes AS "priceKes", p.stock,
              p.grading_enabled AS "gradingEnabled"
       FROM products p
       JOIN vendors v ON v.id = p.vendor_id
       WHERE p.id = ANY($1::uuid[])
         AND p.status = 'approved'
         AND v.status = 'verified'
       ORDER BY p.id
       FOR UPDATE OF p`,
      [items.map((item) => item.productId)],
    )

    const productIds = [...new Set(items.map((item) => item.productId))]
    if (products.rowCount !== productIds.length) {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'One or more products are unavailable' })
      return
    }
    if (new Set(products.rows.map((product) => product.vendorId)).size !== 1) {
      await client.query('ROLLBACK')
      res.status(400).json({ error: 'Place a separate order for each vendor' })
      return
    }

    const productById = new Map(products.rows.map((product) => [product.id, product]))
    const gradedItems = items.filter((item) => item.gradeId)
    const grades = gradedItems.length ? await client.query<{
      id: string
      productId: string
      gradeName: string
      priceKes: number
      stock: number
      minimumOrderQuantity: number
      status: string
    }>(
      `SELECT id, product_id AS "productId", grade_name AS "gradeName",
              price_kes AS "priceKes", stock,
              minimum_order_quantity AS "minimumOrderQuantity", status
       FROM product_grades WHERE id = ANY($1::uuid[])
       ORDER BY id FOR UPDATE`,
      [gradedItems.map((item) => item.gradeId)],
    ) : { rows: [], rowCount: 0 }
    if (grades.rowCount !== gradedItems.length) {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'One or more selected grades are unavailable' })
      return
    }
    const gradeById = new Map(grades.rows.map((grade) => [grade.id, grade]))
    const lineValidation = validateGradeCheckout(items, productById, gradeById)
    if (!lineValidation.ok) {
      await client.query('ROLLBACK')
      res.status(lineValidation.status).json({ error: lineValidation.error })
      return
    }

    const amountKes = items.reduce((total, item, index) => total + lineValidation.unitPrices[index] * item.quantity, config.DELIVERY_FEE_KES)
    if (!Number.isSafeInteger(amountKes) || amountKes > 2_147_483_647) {
      await client.query('ROLLBACK')
      res.status(400).json({ error: 'Order total exceeds the supported limit' })
      return
    }

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO orders (
         buyer_id, vendor_id, idempotency_key, request_hash, amount_kes, delivery_kes,
         delivery_address, order_status, payment_status, escrow_status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'placed', 'pending', 'none')
       ON CONFLICT (buyer_id, idempotency_key) DO NOTHING
       RETURNING id`,
      [
        req.user.id,
        products.rows[0].vendorId,
        idempotencyKey,
        requestHash,
        amountKes,
        config.DELIVERY_FEE_KES,
        parsed.data.address,
      ],
    )

    if (!inserted.rowCount) {
      const existing = await client.query<{
        id: string
        requestHash: string
        amountKes: number
        deliveryKes: number
      }>(
        `SELECT id, request_hash AS "requestHash",
                amount_kes AS "amountKes", delivery_kes AS "deliveryKes"
         FROM orders WHERE buyer_id = $1 AND idempotency_key = $2`,
        [req.user.id, idempotencyKey],
      )
      await client.query('COMMIT')
      if (existing.rows[0]?.requestHash !== requestHash) {
        res.status(409).json({ error: 'Idempotency key was already used for a different order' })
        return
      }
      res.status(200).json({
        orderId: existing.rows[0].id,
        amountKes: existing.rows[0].amountKes,
        deliveryKes: existing.rows[0].deliveryKes,
        reused: true,
      })
      return
    }

    const orderId = inserted.rows[0].id
    for (const item of items) {
      const product = productById.get(item.productId)!
      const grade = item.gradeId ? gradeById.get(item.gradeId)! : null
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_grade_id, product_grade_name_snapshot, quantity, unit_price_kes)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [orderId, item.productId, grade?.id ?? null, grade?.gradeName ?? null, item.quantity, grade?.priceKes ?? product.priceKes],
      )
      if (grade) {
        await client.query('UPDATE product_grades SET stock = stock - $1, updated_at = now() WHERE id = $2', [item.quantity, grade.id])
      } else {
        await client.query('UPDATE products SET stock = stock - $1, updated_at = now() WHERE id = $2', [item.quantity, item.productId])
      }
    }

    await client.query('COMMIT')
    res.status(201).json({ orderId, amountKes, deliveryKes: config.DELIVERY_FEE_KES, reused: false })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

ordersRouter.post('/:id/cancel', requireUser, async (req, res, next) => {
  const id = z.string().uuid().safeParse(req.params.id)
  if (!id.success) {
    res.status(400).json({ error: 'Invalid order ID' })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const order = await client.query<{ orderStatus: string; paymentStatus: string }>(
      `SELECT order_status AS "orderStatus", payment_status AS "paymentStatus"
       FROM orders WHERE id = $1 AND buyer_id = $2 FOR UPDATE`,
      [id.data, req.user!.id],
    )
    if (!order.rowCount) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Order not found' })
      return
    }

    if (order.rows[0].orderStatus === 'cancelled') {
      await client.query('COMMIT')
      res.json({ orderId: id.data, orderStatus: 'cancelled' })
      return
    }
    if (order.rows[0].orderStatus !== 'placed' || order.rows[0].paymentStatus !== 'pending') {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'Only unpaid orders can be cancelled' })
      return
    }

    const activePayment = await client.query(
      `SELECT 1 FROM payments
       WHERE order_id = $1 AND status IN ('initiated', 'pending')
       LIMIT 1`,
      [id.data],
    )
    if (activePayment.rowCount) {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'A payment request is active. Check its status before cancelling this order.' })
      return
    }

    await client.query(
      `UPDATE products p
       SET stock = p.stock + oi.quantity, updated_at = now()
       FROM order_items oi
       WHERE oi.order_id = $1 AND oi.product_id = p.id AND oi.product_grade_id IS NULL`,
      [id.data],
    )
    await client.query(
      `UPDATE product_grades pg
       SET stock = pg.stock + oi.quantity, updated_at = now()
       FROM order_items oi
       WHERE oi.order_id = $1 AND oi.product_grade_id = pg.id`,
      [id.data],
    )
    await client.query(
      `UPDATE orders SET order_status = 'cancelled', updated_at = now()
       WHERE id = $1`,
      [id.data],
    )
    await client.query('COMMIT')
    res.json({ orderId: id.data, orderStatus: 'cancelled' })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})
