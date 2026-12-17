import assert from 'node:assert/strict'
import test from 'node:test'
import {
  callbackTokenMatches,
  parseStkCallback,
  successfulCallbackMatchesPayment,
} from './darajaCallback.js'

const validPayload = {
  Body: {
    stkCallback: {
      MerchantRequestID: 'merchant-1',
      CheckoutRequestID: 'checkout-1',
      ResultCode: 0,
      ResultDesc: 'Success',
      CallbackMetadata: {
        Item: [
          { Name: 'Amount', Value: 1250 },
          { Name: 'MpesaReceiptNumber', Value: 'RCP123' },
          { Name: 'PhoneNumber', Value: 254712345678 },
        ],
      },
    },
  },
}

test('callback token must exactly match a configured secret', () => {
  assert.equal(callbackTokenMatches('a'.repeat(32), 'a'.repeat(32)), true)
  assert.equal(callbackTokenMatches('a'.repeat(31), 'a'.repeat(32)), false)
  assert.equal(callbackTokenMatches('a'.repeat(32), undefined), false)
})

test('callback parser rejects incomplete or incorrectly typed payloads', () => {
  assert.equal(parseStkCallback(validPayload).success, true)
  assert.equal(parseStkCallback({ Body: { stkCallback: { CheckoutRequestID: 'x' } } }).success, false)
})

test('successful callback requires matching amount, phone, and receipt', () => {
  const parsed = parseStkCallback(validPayload)
  assert.equal(parsed.success, true)
  if (!parsed.success) return

  assert.equal(successfulCallbackMatchesPayment(parsed.data.Body.stkCallback, {
    amountKes: 1250,
    phoneNumber: '254712345678',
  }), true)
  assert.equal(successfulCallbackMatchesPayment(parsed.data.Body.stkCallback, {
    amountKes: 999,
    phoneNumber: '254712345678',
  }), false)
  assert.equal(successfulCallbackMatchesPayment(parsed.data.Body.stkCallback, {
    amountKes: 1250,
    phoneNumber: '254700000000',
  }), false)
})
