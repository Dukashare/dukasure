import { createHash } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { config } from '../config.js'
import { pool } from '../db/pool.js'
import { requireUser, requireRole } from '../auth/requireUser.js'
import { assertDarajaConfigured, initiateStkPush } from '../lib/daraja.js'
import { callbackTokenMatches, parseStkCallback, successfulCallbackMatchesPayment } from '../lib/darajaCallback.js'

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
  try {
    assertDarajaConfigured()
  } catch (error) {
    res.status(503).json({ error: error instanceof Error ? error.message : 'M-Pesa payments are not configured' })
    return
  }

  const requestHash = createHash('sha256')
    .update(JSON.stringify({ orderId: parsed.data.orderId, phone: parsed.data.phone }))
    .digest('hex')

  const client = await pool.connect()
  let paymentId: string
  let amountKes: number
  try {
    await client.query('BEGIN')

    // Lock the order.
    const order = await client.query<{ id: string; amountKes: number; paymentStatus: string; orderStatus: string }>(
      `SELECT id, amount_kes AS "amountKes", payment_status AS "paymentStatus", order_status AS "orderStatus"
       FROM orders WHERE id = $1 AND buyer_id = $2 FOR UPDATE`,
      [parsed.data.orderId, req.user!.id],
    )
    if (!order.rowCount) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Order not found' })
      return
    }
    if (order.rows[0].paymentStatus !== 'pending' || order.rows[0].orderStatus !== 'placed') {
      await client.query('ROLLBACK')
      res.status(409).json({ error: 'Order is not pending payment' })
      return
    }
    amountKes = order.rows[0].amountKes

    const sameKey = await client.query<{ id: string; status: string; requestHash: string }>(
      `SELECT id, status, request_hash AS "requestHash"
       FROM payments WHERE order_id = $1 AND idempotency_key = $2`,
      [parsed.data.orderId, idempotencyKey],
    )
    if (sameKey.rowCount) {
      await client.query('COMMIT')
      if (sameKey.rows[0].requestHash !== requestHash) {
        res.status(409).json({ error: 'Idempotency key was already used for a different payment request' })
        return
      }
      res.status(200).json({ paymentId: sameKey.rows[0].id, status: sameKey.rows[0].status, reused: true })
      return
    }

    const active = await client.query<{ id: string; status: string }>(
      `SELECT id, status FROM payments
       WHERE order_id = $1 AND status IN ('initiated', 'pending')
       ORDER BY created_at DESC LIMIT 1`,
      [parsed.data.orderId],
    )
    if (active.rowCount) {
      await client.query('COMMIT')
      res.status(200).json({ paymentId: active.rows[0].id, status: active.rows[0].status, reused: true })
      return
    }

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO payments (order_id, buyer_id, amount_kes, phone_number, status, idempotency_key, request_hash)
       VALUES ($1, $2, $3, $4, 'initiated', $5, $6)
       RETURNING id`,
      [
        parsed.data.orderId,
        req.user!.id,
        order.rows[0].amountKes,
        parsed.data.phone,
        idempotencyKey,
        requestHash,
      ],
    )
    paymentId = inserted.rows[0].id
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    next(error)
    return
  } finally {
    client.release()
  }

  try {
    const stkResult = await initiateStkPush({
      phone: parsed.data.phone,
      amount: amountKes,
      accountReference: parsed.data.orderId.slice(0, 12),
      transactionDesc: `Dukasure order ${parsed.data.orderId.slice(0, 8)}`,
    })
    if (stkResult.ResponseCode !== '0') {
      await pool.query(
        `UPDATE payments SET status = 'failed', failed_at = now(), failure_reason = $1, updated_at = now()
         WHERE id = $2 AND status = 'initiated'`,
        [stkResult.ResponseDescription || 'STK Push rejected', paymentId],
      )
      res.json({
        paymentId,
        status: 'failed',
        failureReason: stkResult.ResponseDescription || 'STK Push rejected',
      })
      return
    }

    await pool.query(
      `UPDATE payments SET checkout_request_id = $1, merchant_request_id = $2, status = 'pending', updated_at = now()
       WHERE id = $3 AND status = 'initiated'`,
      [stkResult.CheckoutRequestID, stkResult.MerchantRequestID, paymentId],
    )
    res.status(201).json({
      paymentId,
      status: 'pending',
      customerMessage: stkResult.CustomerMessage,
    })
  } catch (error) {
    console.error(JSON.stringify({
      event: 'mpesa_stk_outcome_unknown',
      paymentId,
      errorName: error instanceof Error ? error.name : 'UnknownError',
    }))
    await pool.query(
      `UPDATE payments SET failure_reason = $1, updated_at = now()
       WHERE id = $2 AND status = 'initiated'`,
      ['STK Push outcome unknown. Verify this request before initiating another payment.', paymentId],
    )
    res.status(202).json({
      paymentId,
      status: 'initiated',
      outcome: 'unknown',
      message: 'Payment request status is being verified. Do not send another payment request.',
    })
  }
})

// Daraja callback authenticated with a high-entropy secret embedded in its configured URL.
paymentsRouter.post('/callback', async (req, res, next) => {
  if (!config.MPESA_CALLBACK_TOKEN) {
    res.status(503).json({ error: 'Payment callback authentication is not configured' })
    return
  }
  if (!callbackTokenMatches(req.query.callbackToken, config.MPESA_CALLBACK_TOKEN)) {
    res.status(401).json({ error: 'Invalid payment callback token' })
    return
  }

  const parsed = parseStkCallback(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid callback payload', details: parsed.error.flatten() })
    return
  }
  const cb = parsed.data.Body.stkCallback

  try {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      const payment = await client.query<{
        id: string
        orderId: string
        status: string
        amountKes: number
        phoneNumber: string | null
        merchantRequestId: string | null
      }>(
        `SELECT id, order_id AS "orderId", status, amount_kes AS "amountKes",
                phone_number AS "phoneNumber", merchant_request_id AS "merchantRequestId"
         FROM payments WHERE checkout_request_id = $1 FOR UPDATE`,
        [cb.CheckoutRequestID],
      )

      if (!payment.rowCount) {
        const callbackHash = createHash('sha256').update(JSON.stringify(cb)).digest('hex')
        await client.query(
          `INSERT INTO payment_callback_inbox (
             callback_hash, checkout_request_id, merchant_request_id, result_code, payload
           )
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (callback_hash) DO NOTHING`,
          [callbackHash, cb.CheckoutRequestID, cb.MerchantRequestID, cb.ResultCode, JSON.stringify(cb)],
        )
        await client.query('COMMIT')
        res.status(202).json({ ResultCode: 0, ResultDesc: 'Callback retained for payment reconciliation' })
        return
      }

      const p = payment.rows[0]
      if (p.merchantRequestId !== cb.MerchantRequestID) {
        await client.query('ROLLBACK')
        res.status(409).json({ error: 'Callback merchant request does not match the payment' })
        return
      }

      if (p.status === 'confirmed' && cb.ResultCode === 0) {
        await client.query(
          `UPDATE payment_callback_inbox SET reconciled_at = now()
           WHERE checkout_request_id = $1 AND reconciled_at IS NULL`,
          [cb.CheckoutRequestID],
        )
        await client.query('COMMIT')
        res.status(200).json({ ResultCode: 0, ResultDesc: 'Already processed' })
        return
      }
      if (p.status === 'failed' && cb.ResultCode !== 0) {
        await client.query(
          `UPDATE payment_callback_inbox SET reconciled_at = now()
           WHERE checkout_request_id = $1 AND reconciled_at IS NULL`,
          [cb.CheckoutRequestID],
        )
        await client.query('COMMIT')
        res.status(200).json({ ResultCode: 0, ResultDesc: 'Already processed' })
        return
      }
      if (p.status !== 'pending' && p.status !== 'initiated') {
        await client.query('ROLLBACK')
        res.status(409).json({ error: 'Payment is not awaiting a callback' })
        return
      }

      if (cb.ResultCode === 0) {
        if (
          !p.phoneNumber
          || !successfulCallbackMatchesPayment(cb, { amountKes: p.amountKes, phoneNumber: p.phoneNumber })
        ) {
          await client.query('ROLLBACK')
          res.status(409).json({ error: 'Successful callback does not match the requested payment details' })
          return
        }
        const order = await client.query<{ orderStatus: string; paymentStatus: string }>(
          `SELECT order_status AS "orderStatus", payment_status AS "paymentStatus"
           FROM orders WHERE id = $1 FOR UPDATE`,
          [p.orderId],
        )
        if (
          !order.rowCount
          || order.rows[0].orderStatus !== 'placed'
          || order.rows[0].paymentStatus !== 'pending'
        ) {
          await client.query('ROLLBACK')
          res.status(409).json({ error: 'Order is no longer eligible for payment confirmation' })
          return
        }
        const mpesaReceipt = cb.CallbackMetadata!.Item.find((item) => item.Name === 'MpesaReceiptNumber')!.Value

        await client.query(
          `UPDATE payments SET status = 'confirmed', provider_reference = $1, callback_payload = $2, confirmed_at = now(), updated_at = now()
           WHERE id = $3`,
          [mpesaReceipt ?? null, JSON.stringify(cb), p.id],
        )

        await client.query(
          `UPDATE orders SET payment_status = 'confirmed', escrow_status = 'held', updated_at = now()
           WHERE id = $1 AND payment_status = 'pending' AND order_status = 'placed'`,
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
        await client.query(
          `UPDATE payment_callback_inbox SET reconciled_at = now()
           WHERE checkout_request_id = $1 AND reconciled_at IS NULL`,
          [cb.CheckoutRequestID],
        )

        await client.query('COMMIT')
        res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' })
      } else {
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
        await client.query(
          `UPDATE payment_callback_inbox SET reconciled_at = now()
           WHERE checkout_request_id = $1 AND reconciled_at IS NULL`,
          [cb.CheckoutRequestID],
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

paymentsRouter.get('/orders/:orderId/current', requireUser, requireRole('buyer', 'operations'), async (req, res, next) => {
  const orderId = z.string().uuid().safeParse(req.params.orderId)
  if (!orderId.success) {
    res.status(400).json({ error: 'Invalid order ID' })
    return
  }

  try {
    const result = await pool.query(
      `SELECT p.id, p.status, p.amount_kes AS "amountKes", p.provider_reference AS "providerReference",
              p.failure_reason AS "failureReason", p.created_at AS "createdAt"
       FROM payments p
       JOIN orders o ON o.id = p.order_id
       WHERE p.order_id = $1
         AND ($2 = 'operations' OR o.buyer_id = $3)
       ORDER BY p.created_at DESC
       LIMIT 1`,
      [orderId.data, req.user!.role, req.user!.id],
    )
    res.json({ payment: result.rows[0] ?? null })
  } catch (error) {
    next(error)
  }
})

// Get payment status.
paymentsRouter.get('/:id', requireUser, requireRole('buyer', 'operations'), async (req, res, next) => {
  const id = z.string().uuid().safeParse(req.params.id)
  if (!id.success) {
    res.status(400).json({ error: 'Invalid payment ID' })
    return
  }
  try {
    const result = await pool.query(
      `SELECT id, order_id AS "orderId", amount_kes AS "amountKes", status, provider_reference AS "providerReference",
              created_at AS "createdAt", confirmed_at AS "confirmedAt", failed_at AS "failedAt", failure_reason AS "failureReason"
       FROM payments
       WHERE id = $1 AND ($2 = 'operations' OR buyer_id = $3)`,
      [id.data, req.user!.role, req.user!.id],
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
