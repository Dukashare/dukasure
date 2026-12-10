import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db/pool.js'
import { requireUser, requireRole } from '../auth/requireUser.js'
import { initiateStkPush } from '../lib/daraja.js'

export const paymentsRouter = Router()

const stkPushSchema = z.object({
  orderId: z.string().uuid(),
  phone: z.string().regex(/^254\d{9}$/),
})

// Initiate STK Push for an unpaid order.
paymentsRouter.post('/stk-push', requireUser, requireRole('buyer'), async (req, res, next) => {
  const parsed = stkPushSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment request', details: parsed.error.flatten() })
    return
  }

  const idempotencyKey = req.header('idempotency-key') || `stk-${parsed.data.orderId}`
  if (idempotencyKey.length > 128) {
    res.status(400).json({ error: 'Idempotency key too long' })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    // Lock the order.
    const order = await client.query<{ id: string; amountKes: number; paymentStatus: string; buyerId: string }>(
      `SELECT id, amount_kes AS "amountKes", payment_status AS "paymentStatus", buyer_id AS "buyerId"
       FROM orders WHERE id = $1 AND buyer_id = $2 FOR UPDATE`,
      [parsed.data.orderId, req.user!.id],
    )
    if (!order.rowCount) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Order not found' })
      return
    }
    if (order.rows[0].paymentStatus !== 'pending') {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'Order is not pending payment' })
      return
    }

    // Check for existing payment with same idempotency key.
    const existing = await client.query<{ id: string; status: string; checkoutRequestId: string }>(
      `SELECT id, status, checkout_request_id AS "checkoutRequestId"
       FROM payments WHERE order_id = $1 AND idempotency_key = $2`,
      [parsed.data.orderId, idempotencyKey],
    )
    if (existing.rowCount) {
      await client.query('COMMIT')
      res.status(200).json({ paymentId: existing.rows[0].id, status: existing.rows[0].status, reused: true })
      return
    }

    const amount = order.rows[0].amountKes
    let stkResult
    try {
      stkResult = await initiateStkPush({
        phone: parsed.data.phone,
        amount,
        accountReference: parsed.data.orderId.slice(0, 12),
        transactionDesc: `Dukasure order ${parsed.data.orderId.slice(0, 8)}`,
      })
    } catch (error) {
      await client.query('ROLLBACK')
      res.status(502).json({ error: error instanceof Error ? error.message : 'STK Push failed' })
      return
    }

    if (stkResult.ResponseCode !== '0') {
      await client.query('ROLLBACK')
      res.status(502).json({ error: stkResult.ResponseDescription || 'STK Push rejected' })
      return
    }

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO payments (order_id, buyer_id, amount_kes, checkout_request_id, merchant_request_id, status, idempotency_key, request_hash)
       VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7)
       RETURNING id`,
      [
        parsed.data.orderId,
        req.user!.id,
        amount,
        stkResult.CheckoutRequestID,
        stkResult.MerchantRequestID,
        idempotencyKey,
        idempotencyKey,
      ],
    )

    await client.query('COMMIT')
    res.status(201).json({
      paymentId: inserted.rows[0].id,
      checkoutRequestId: stkResult.CheckoutRequestID,
      status: 'pending',
      customerMessage: stkResult.CustomerMessage,
    })
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
  } finally {
    client.release()
  }
})

// Daraja callback (no auth — verified by payload structure).
paymentsRouter.post('/callback', async (req, res, next) => {
  try {
    const body = req.body as {
      Body?: {
        stkCallback?: {
          MerchantRequestID: string
          CheckoutRequestID: string
          ResultCode: number
          ResultDesc: string
          CallbackMetadata?: { Item: Array<{ Name: string; Value: string | number }> }
        }
      }
    }

    const cb = body?.Body?.stkCallback
    if (!cb?.CheckoutRequestID) {
      res.status(400).json({ error: 'Invalid callback payload' })
      return
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      const payment = await client.query<{ id: string; orderId: string; status: string; amountKes: number }>(
        `SELECT id, order_id AS "orderId", status, amount_kes AS "amountKes"
         FROM payments WHERE checkout_request_id = $1 FOR UPDATE`,
        [cb.CheckoutRequestID],
      )

      if (!payment.rowCount) {
        await client.query('ROLLBACK')
        res.status(404).json({ error: 'Payment not found' })
        return
      }

      const p = payment.rows[0]

      // Idempotent: skip if already processed.
      if (p.status === 'confirmed' || p.status === 'failed') {
        await client.query('COMMIT')
        res.status(200).json({ ResultCode: 0, ResultDesc: 'Already processed' })
        return
      }

      if (cb.ResultCode === 0) {
        // Payment confirmed.
        const mpesaReceipt = cb.CallbackMetadata?.Item?.find((i) => i.Name === 'MpesaReceiptNumber')?.Value

        await client.query(
          `UPDATE payments SET status = 'confirmed', provider_reference = $1, callback_payload = $2, confirmed_at = now(), updated_at = now()
           WHERE id = $3`,
          [mpesaReceipt ?? null, JSON.stringify(cb), p.id],
        )

        await client.query(
          `UPDATE orders SET payment_status = 'confirmed', updated_at = now() WHERE id = $1`,
          [p.orderId],
        )

        // Create ledger entries: buyer funds -> escrow hold.
        await client.query(
          `INSERT INTO ledger_entries (order_id, payment_id, entry_type, account, amount_kes, description, idempotency_key)
           VALUES ($1, $2, 'credit', 'escrow_hold', $3, 'M-Pesa payment received', $4)`,
          [p.orderId, p.id, p.amountKes, `ledger-credit-${p.id}`],
        )

        // Create escrow hold with 72-hour release deadline.
        await client.query(
          `INSERT INTO escrow_holds (order_id, payment_id, amount_kes, status, release_deadline)
           VALUES ($1, $2, $3, 'held', now() + interval '72 hours')
           ON CONFLICT (order_id) DO UPDATE SET status = 'held', amount_kes = $3, payment_id = $2, held_at = now(), release_deadline = now() + interval '72 hours', updated_at = now()`,
          [p.orderId, p.id, p.amountKes],
        )

        // Audit event.
        await client.query(
          `INSERT INTO audit_events (entity_type, entity_id, action, payload)
           VALUES ('payment', $1, 'payment_confirmed', $2)`,
          [p.id, JSON.stringify({ mpesaReceipt, resultCode: cb.ResultCode })],
        )

        await client.query('COMMIT')
        res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' })
      } else {
        // Payment failed.
        await client.query(
          `UPDATE payments SET status = 'failed', callback_payload = $1, failed_at = now(), failure_reason = $2, updated_at = now()
           WHERE id = $3`,
          [JSON.stringify(cb), cb.ResultDesc, p.id],
        )

        await client.query(
          `INSERT INTO audit_events (entity_type, entity_id, action, payload)
           VALUES ('payment', $1, 'payment_failed', $2)`,
          [p.id, JSON.stringify({ resultCode: cb.ResultCode, resultDesc: cb.ResultDesc })],
        )

        await client.query('COMMIT')
        res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' })
      }
    } catch (error) {
      await client.query('ROLLBACK')
      next(error)
    } finally {
      client.release()
    }
  } catch (error) {
    next(error)
  }
})

// Get payment status.
paymentsRouter.get('/:id', requireUser, async (req, res, next) => {
  const id = req.params.id
  try {
    const result = await pool.query(
      `SELECT id, order_id AS "orderId", amount_kes AS "amountKes", status, provider_reference AS "providerReference",
              created_at AS "createdAt", confirmed_at AS "confirmedAt", failed_at AS "failedAt", failure_reason AS "failureReason"
       FROM payments WHERE id = $1`,
      [id],
    )
    if (!result.rowCount) {
      res.status(404).json({ error: 'Payment not found' })
      return
    }
    res.json({ payment: result.rows[0] })
  } catch (error) {
    next(error)
  }
})
