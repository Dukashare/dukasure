import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CheckCircle2, LoaderCircle, Smartphone, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { DoodleAsset } from '@/components/doodles'
import { formatKes, isKePhone } from '@/lib/format'
import { ApiError } from '@/lib/api'
import { useApp, useLocaleText } from '@/store/AppState'

type PaymentStatus = 'idle' | 'request_sent' | 'check_phone' | 'verifying' | 'unknown' | 'confirmed' | 'failed'

export function MPesaCheckoutSheet({
  orderId,
  amountKes,
  phone,
  onClose,
}: {
  orderId: string
  amountKes: number
  phone: string
  onClose: () => void
}) {
  const { initiatePayment, getPaymentStatus, getCurrentPayment, refreshOrders } = useApp()
  const localize = useLocaleText()
  const [paymentPhone, setPaymentPhone] = useState(phone)
  const [status, setStatus] = useState<PaymentStatus>('idle')
  const [error, setError] = useState('')
  const idempotencyKey = useRef<string>(crypto.randomUUID())
  const paymentId = useRef<string | null>(null)
  const polling = useRef(false)

  useEffect(() => {
    if (!polling.current) return
    let active = true
    async function checkStatus() {
      try {
        const result = paymentId.current
          ? await getPaymentStatus(paymentId.current)
          : await getCurrentPayment(orderId)
        if (!active || !result) return
        paymentId.current = result.id
        if (result.status === 'confirmed') {
          polling.current = false
          setStatus('confirmed')
          await refreshOrders()
        } else if (result.status === 'failed') {
          polling.current = false
          setStatus('failed')
          setError(result.failureReason || 'The M-Pesa payment failed or was cancelled.')
        } else {
          setStatus((current) => current === 'verifying' ? current : result.status === 'pending' ? 'check_phone' : 'unknown')
        }
      } catch (reason) {
        if (!active) return
        polling.current = false
        setStatus('unknown')
        setError(reason instanceof Error ? reason.message : 'Could not verify payment status. Do not send another payment request.')
      }
    }
    const timer = window.setInterval(() => void checkStatus(), 3000)
    void checkStatus()
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [getCurrentPayment, getPaymentStatus, orderId, refreshOrders, status])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (status === 'request_sent' || status === 'check_phone' || status === 'verifying') return
    setError('')
    if (!isKePhone(paymentPhone)) {
      setError('Enter a valid Kenyan M-Pesa number.')
      return
    }
    setStatus('request_sent')
    try {
      const result = await initiatePayment(orderId, paymentPhone, idempotencyKey.current)
      paymentId.current = result.paymentId
      polling.current = true
      setStatus(result.status === 'failed' ? 'failed' : result.outcome === 'unknown' ? 'unknown' : 'check_phone')
      if (result.status === 'failed') {
        polling.current = false
        setError('M-Pesa did not accept the request. You can safely retry.')
        idempotencyKey.current = crypto.randomUUID()
      } else if (result.outcome === 'unknown') {
        setError('We could not confirm whether the prompt reached your phone. Do not retry while we check the payment status.')
      }
    } catch (reason) {
      if (reason instanceof ApiError && [400, 401, 403, 404, 409, 503].includes(reason.status)) {
        setStatus('failed')
        setError(reason.message)
      } else {
        setStatus('unknown')
        polling.current = true
        setError('The request response was lost. Checking the order for an existing payment; do not retry yet.')
      }
    }
  }

  const step = status === 'idle' ? 0 : status === 'request_sent' ? 1 : status === 'check_phone' ? 2 : status === 'verifying' || status === 'unknown' ? 3 : 4
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-overlay/35 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="mpesa-title">
      <section className="glass-panel glass-panel-mobile max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-b-none border border-line p-5 text-ink sm:rounded-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">M-Pesa checkout</p>
            <h2 id="mpesa-title" className="mt-1 font-display text-xl font-bold">{formatKes(amountKes)}</h2>
          </div>
          <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-control border border-line text-muted" aria-label="Close payment sheet">X</button>
        </div>
        <div className="mt-5 flex gap-1" aria-label={`Payment progress, step ${step} of 4`}>
          {[1, 2, 3, 4].map((item) => <span key={item} className={`h-1 flex-1 rounded-full ${item <= step ? 'bg-brand' : 'bg-line'}`} />)}
        </div>
        {status === 'idle' || status === 'failed' ? (
          <form onSubmit={submit} className="mt-5">
            <TextField id="mpesa-phone" label="M-Pesa phone number" type="tel" inputMode="tel" value={paymentPhone} onChange={(event) => setPaymentPhone(event.target.value)} />
            <p className="mt-2 text-xs leading-5 text-muted">{localize({ en: 'DUKASURE will never ask for your M-Pesa PIN. Enter it only on your phone.', sw: 'DUKASURE haitakuomba PIN yako ya M-Pesa. Iweke kwenye simu yako pekee.' })}</p>
            {error ? <p role="alert" className="mt-3 text-sm text-alert-ink">{error}</p> : null}
            <Button type="submit" className="mt-4 w-full" disabled={!isKePhone(paymentPhone)}>
              {status === 'failed' ? 'Retry M-Pesa request' : 'Send M-Pesa prompt'}
            </Button>
          </form>
        ) : null}
        {status === 'request_sent' ? <div className="mt-6 text-center"><LoaderCircle className="mx-auto animate-spin text-primary" /><p className="mt-3 font-semibold">Request Sent</p><p className="mt-1 text-sm text-muted">Sending an STK Push to your phone.</p></div> : null}
        {status === 'check_phone' || status === 'verifying' ? (
          <div className="mt-6 text-center">
            {status === 'check_phone' ? <Smartphone className="mx-auto text-primary" /> : <LoaderCircle className="mx-auto animate-spin text-primary" />}
            <p className="mt-3 font-semibold">{status === 'check_phone' ? 'Check Phone for PIN' : 'Verifying Payment'}</p>
            <p className="mt-1 text-sm text-muted">{status === 'check_phone' ? 'Enter your M-Pesa PIN only on your phone.' : 'Waiting for backend-confirmed payment status.'}</p>
            {status === 'check_phone' ? <button type="button" onClick={() => setStatus('verifying')} className="mt-3 min-h-11 text-sm font-medium text-primary underline">I entered my PIN</button> : null}
          </div>
        ) : null}
        {status === 'unknown' ? (
          <div className="mt-6 text-center">
            <LoaderCircle className="mx-auto animate-spin text-primary" />
            <p className="mt-3 font-semibold">Payment status unknown</p>
            <p role="status" className="mt-1 text-sm text-muted">{error || 'Checking the order payment record. Keep this screen open and do not send another payment request.'}</p>
            <button type="button" onClick={() => { polling.current = true; setStatus('verifying') }} className="mt-3 min-h-11 text-sm font-medium text-primary underline">Check status now</button>
          </div>
        ) : null}
        {status === 'confirmed' ? (
          <div className="mt-6 text-center"><CheckCircle2 className="mx-auto text-primary" size={36} /><p className="mt-3 font-semibold">Payment Confirmed</p><p className="mt-1 text-sm text-muted">Funds are held securely in escrow.</p><Button className="mt-4 w-full" onClick={onClose}>View order</Button></div>
        ) : null}
        {status === 'failed' ? <div className="mt-2 text-center"><XCircle className="mx-auto text-alert-ink" /><DoodleAsset kind={74} className="mx-auto mt-2 text-primary" size={48} /></div> : null}
      </section>
    </div>
  )
}
