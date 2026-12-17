import { config } from '../config.js'

const DARAJA_BASE = config.MPESA_ENV === 'production'
  ? 'https://api.safaricom.co.ke'
  : 'https://sandbox.safaricom.co.ke'

let cachedToken: { token: string; expiresAt: number } | null = null

export function assertDarajaConfigured() {
  if (
    !config.MPESA_CONSUMER_KEY
    || !config.MPESA_CONSUMER_SECRET
    || !config.MPESA_SHORTCODE
    || !config.MPESA_PASSKEY
    || !config.MPESA_CALLBACK_URL
    || !config.MPESA_CALLBACK_TOKEN
  ) {
    throw new Error('M-Pesa payment configuration is incomplete')
  }
}

export async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token
  }

  const key = config.MPESA_CONSUMER_KEY
  const secret = config.MPESA_CONSUMER_SECRET
  if (!key || !secret) {
    throw new Error('MPESA_CONSUMER_KEY and MPESA_CONSUMER_SECRET are required')
  }

  const auth = Buffer.from(`${key}:${secret}`).toString('base64')
  const response = await fetch(`${DARAJA_BASE}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  })

  if (!response.ok) {
    throw new Error(`Daraja auth failed: ${response.status} ${response.statusText}`)
  }

  const data = (await response.json()) as { access_token: string; expires_in: string }
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in) - 60) * 1000,
  }
  return cachedToken.token
}

export type StkPushResult = {
  MerchantRequestID: string
  CheckoutRequestID: string
  ResponseCode: string
  ResponseDescription: string
  CustomerMessage: string
}

export async function initiateStkPush(params: {
  phone: string
  amount: number
  accountReference: string
  transactionDesc: string
}): Promise<StkPushResult> {
  assertDarajaConfigured()
  const shortcode = config.MPESA_SHORTCODE
  const passkey = config.MPESA_PASSKEY
  const callbackUrl = config.MPESA_CALLBACK_URL
  const callbackToken = config.MPESA_CALLBACK_TOKEN
  if (!shortcode || !passkey || !callbackUrl || !callbackToken) {
    throw new Error('MPESA_SHORTCODE, MPESA_PASSKEY, MPESA_CALLBACK_URL, and MPESA_CALLBACK_TOKEN are required')
  }

  const token = await getAccessToken()
  const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14)
  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64')
  const authenticatedCallbackUrl = new URL(callbackUrl)
  authenticatedCallbackUrl.searchParams.set('callbackToken', callbackToken)

  const response = await fetch(`${DARAJA_BASE}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: params.amount,
      PartyA: params.phone,
      PartyB: shortcode,
      PhoneNumber: params.phone,
      CallBackURL: authenticatedCallbackUrl.toString(),
      AccountReference: params.accountReference,
      TransactionDesc: params.transactionDesc,
    }),
  })

  if (!response.ok) {
    throw new Error(`STK Push failed: ${response.status} ${response.statusText}`)
  }

  return (await response.json()) as StkPushResult
}
