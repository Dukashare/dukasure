import { createHash } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { config } from '../config.js'
import { pool } from '../db/pool.js'
import { requireUser } from '../auth/requireUser.js'

const createOrderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().uuid(),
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

export const ordersRouter = Router()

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
    .sort((a, b) => a.productId.localeCompare(b.productId))
  if (new Set(items.map((item) => item.productId)).size !== items.length) {
    res.status(400).json({ error: 'Each product may only appear once per order' })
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
    }>(
      `SELECT p.id, p.vendor_id AS "vendorId", p.price_kes AS "priceKes", p.stock
       FROM products p
       JOIN vendors v ON v.id = p.vendor_id
       WHERE p.id = ANY($1::uuid[])
         AND p.status = 'approved'
         AND v.status = 'verified'
       ORDER BY p.id
       FOR UPDATE OF p`,
      [items.map((item) => item.productId)],
    )

    if (products.rowCount !== items.length) {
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
    for (const item of items) {
      if (item.quantity > productById.get(item.productId)!.stock) {
        await client.query('ROLLBACK')
        res.status(409).json({ error: `Insufficient stock for product ${item.productId}` })
        return
      }
    }

    const amountKes = items.reduce((total, item) => {
      return total + productById.get(item.productId)!.priceKes * item.quantity
    }, config.DELIVERY_FEE_KES)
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
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price_kes)
         VALUES ($1, $2, $3, $4)`,
        [orderId, item.productId, item.quantity, product.priceKes],
      )
      await client.query(
        'UPDATE products SET stock = stock - $1, updated_at = now() WHERE id = $2',
        [item.quantity, item.productId],
      )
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
