import { createHash, randomInt } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { config } from '../config.js'
import { pool } from '../db/pool.js'
import { requireRole, requireUser } from '../auth/requireUser.js'

export const ordersRouter = Router()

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

// Generate a delivery OTP (vendor only).
ordersRouter.post('/:id/delivery-otp', requireUser, requireRole('vendor', 'operations'), async (req, res, next) => {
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
       FROM orders WHERE id = $1 FOR UPDATE`,
      [id.data],
    )
    if (!order.rowCount) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Order not found' })
      return
    }
    if (order.rows[0].orderStatus !== 'placed' && order.rows[0].orderStatus !== 'preparing') {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'Order is not ready for delivery' })
      return
    }
    if (order.rows[0].paymentStatus !== 'confirmed') {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'Payment must be confirmed before delivery' })
      return
    }

    const otp = String(randomInt(100000, 999999))
    const hash = createHash('sha256').update(otp).digest('hex')
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

    await client.query(
      `UPDATE orders SET delivery_otp_hash = $1, delivery_otp_expires_at = $2, order_status = 'out_for_delivery', updated_at = now()
       WHERE id = $3`,
      [hash, expiresAt, id.data],
    )

    await client.query(
      `INSERT INTO audit_events (actor_id, actor_role, entity_type, entity_id, action, payload)
       VALUES ($1, $2, 'order', $3, 'delivery_otp_generated', $4)`,
      [req.user!.id, req.user!.role, id.data, JSON.stringify({ expiresAt })],
    )

    await client.query('COMMIT')
    // In production, OTP is sent to buyer via SMS; returned here for demo/testing.
    res.json({ orderId: id.data, otp, expiresAt })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

// Buyer confirms delivery with OTP.
ordersRouter.post('/:id/confirm-delivery', requireUser, requireRole('buyer'), async (req, res, next) => {
  const id = z.string().uuid().safeParse(req.params.id)
  const body = z.object({ otp: z.string().length(6) }).safeParse(req.body)
  if (!id.success || !body.success) {
    res.status(400).json({ error: 'Invalid request' })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const order = await client.query<{
      orderStatus: string; buyerId: string; otpHash: string | null; otpExpires: Date | null; escrowStatus: string
    }>(
      `SELECT order_status AS "orderStatus", buyer_id AS "buyerId", delivery_otp_hash AS "otpHash",
              delivery_otp_expires_at AS "otpExpires", escrow_status AS "escrowStatus"
       FROM orders WHERE id = $1 AND buyer_id = $2 FOR UPDATE`,
      [id.data, req.user!.id],
    )
    if (!order.rowCount) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Order not found' })
      return
    }
    const o = order.rows[0]
    if (o.orderStatus !== 'out_for_delivery') {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'Order is not out for delivery' })
      return
    }
    if (!o.otpHash || !o.otpExpires || new Date() > new Date(o.otpExpires)) {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'OTP expired or not generated' })
      return
    }
    const submittedHash = createHash('sha256').update(body.data.otp).digest('hex')
    if (submittedHash !== o.otpHash) {
      await client.query('ROLLBACK')
      res.status(400).json({ error: 'Invalid OTP' })
      return
    }

    const autoReleaseAt = new Date(Date.now() + 72 * 60 * 60 * 1000)

    await client.query(
      `UPDATE orders SET order_status = 'delivered', delivery_confirmed_at = now(), delivery_otp_hash = NULL, auto_release_at = $1, updated_at = now()
       WHERE id = $2`,
      [autoReleaseAt, id.data],
    )

    // Freeze check: if an open dispute exists, don't schedule auto-release.
    const dispute = await client.query(
      `SELECT 1 FROM disputes WHERE order_id = $1 AND status IN ('open', 'under_review')`,
      [id.data],
    )
    if (dispute.rowCount) {
      await client.query(`UPDATE orders SET auto_release_at = NULL WHERE id = $1`, [id.data])
      await client.query(`UPDATE escrow_holds SET status = 'frozen', frozen_at = now(), updated_at = now() WHERE order_id = $1`, [id.data])
    }

    await client.query(
      `INSERT INTO audit_events (actor_id, actor_role, entity_type, entity_id, action, payload)
       VALUES ($1, 'buyer', 'order', $2, 'delivery_confirmed', $3)`,
      [req.user!.id, id.data, JSON.stringify({ autoReleaseAt: dispute.rowCount ? null : autoReleaseAt })],
    )

    await client.query('COMMIT')
    res.json({ orderId: id.data, orderStatus: 'delivered', autoReleaseAt: dispute.rowCount ? null : autoReleaseAt })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

// Process auto-releases (admin/ops or cron).
ordersRouter.post('/process-auto-releases', requireUser, requireRole('operations'), async (_req, res, next) => {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const due = await client.query<{ id: string; orderId: string }>(
      `SELECT eh.id, eh.order_id AS "orderId"
       FROM escrow_holds eh
       JOIN orders o ON o.id = eh.order_id
       WHERE eh.status = 'held'
         AND o.auto_release_at IS NOT NULL
         AND o.auto_release_at <= now()
         AND NOT EXISTS (SELECT 1 FROM disputes d WHERE d.order_id = o.id AND d.status IN ('open', 'under_review'))`,
    )

    let released = 0
    for (const row of due.rows) {
      await client.query(
        `UPDATE escrow_holds SET status = 'released', released_at = now(), updated_at = now() WHERE id = $1`,
        [row.id],
      )
      await client.query(
        `UPDATE orders SET order_status = 'completed', escrow_status = 'released', updated_at = now() WHERE id = $1`,
        [row.orderId],
      )
      await client.query(
        `INSERT INTO ledger_entries (order_id, entry_type, account, amount_kes, description, idempotency_key)
         SELECT $1, 'debit', 'escrow_hold', amount_kes, 'Auto-release to vendor', 'auto-release-' || $1
         FROM escrow_holds WHERE id = $2`,
        [row.orderId, row.id],
      )
      await client.query(
        `INSERT INTO audit_events (entity_type, entity_id, action, payload)
         VALUES ('order', $1, 'auto_release', $2)`,
        [row.orderId, JSON.stringify({ releasedAt: new Date().toISOString() })],
      )
      released++
    }

    await client.query('COMMIT')
    res.json({ processed: released })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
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

    await client.query(
      `UPDATE products p
       SET stock = p.stock + oi.quantity, updated_at = now()
       FROM order_items oi
       WHERE oi.order_id = $1 AND oi.product_id = p.id`,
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
