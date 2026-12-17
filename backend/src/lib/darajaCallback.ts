import { timingSafeEqual } from 'node:crypto'
import { z } from 'zod'

const stkCallbackSchema = z.object({
  Body: z.object({
    stkCallback: z.object({
      MerchantRequestID: z.string().min(1),
      CheckoutRequestID: z.string().min(1),
      ResultCode: z.number().int(),
      ResultDesc: z.string(),
      CallbackMetadata: z.object({
        Item: z.array(z.object({
          Name: z.string(),
          Value: z.union([z.string(), z.number()]),
        })),
      }).optional(),
    }),
  }),
})

export type StkCallback = z.infer<typeof stkCallbackSchema>['Body']['stkCallback']

export function parseStkCallback(value: unknown) {
  return stkCallbackSchema.safeParse(value)
}

export function callbackTokenMatches(received: unknown, expected: string | undefined) {
  if (typeof received !== 'string' || !expected) return false
  const receivedBytes = Buffer.from(received)
  const expectedBytes = Buffer.from(expected)
  return receivedBytes.length === expectedBytes.length && timingSafeEqual(receivedBytes, expectedBytes)
}

export function successfulCallbackMatchesPayment(
  callback: StkCallback,
  expected: { amountKes: number; phoneNumber: string },
) {
  const items = callback.CallbackMetadata?.Item
  if (!items) return false

  const amount = items.find((item) => item.Name === 'Amount')?.Value
  const phone = items.find((item) => item.Name === 'PhoneNumber')?.Value
  const receipt = items.find((item) => item.Name === 'MpesaReceiptNumber')?.Value

  return Number.isSafeInteger(Number(amount))
    && Number(amount) === expected.amountKes
    && String(phone) === expected.phoneNumber
    && typeof receipt === 'string'
    && receipt.trim().length > 0
}
