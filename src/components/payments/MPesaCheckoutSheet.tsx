import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CheckCircle2, LoaderCircle, Smartphone, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { DoodleAsset } from '@/components/doodles'
import { formatKes, isKePhone } from '@/lib/format'
import { useApp } from '@/store/AppState'

type PaymentStatus = 'idle' | 'request_sent' | 'check_phone' | 'verifying' | 'confirmed' | 'failed'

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
  const { initiatePayment, getPaymentStatus, refreshOrders } = useApp()
  const [paymentPhone, setPaymentPhone] = useState(phone)
  const [status, setStatus] = useState<PaymentStatus>('idle')
  const [error, setError] = useState('')
  const idempotencyKey = useRef<string>(crypto.randomUUID())
  const paymentId = useRef<string | null>(null)
  const polling = useRef(false)

  useEffect(() => {
    if (!paymentId.current || !polling.current) return
    const id = paymentId.current
    const timer = window.setInterval(async () => {
      try {
        const result = await getPaymentStatus(id)
        if (result.status === 'confirmed') {
          polling.current = false
          setStatus('confirmed')
          await refreshOrders()
          window.clearInterval(timer)
        } else if (result.status === 'failed') {
          polling.current = false
          setStatus('failed')
          setError(result.failureReason || 'The M-Pesa payment failed or was cancelled.')
          window.clearInterval(timer)
        } else {
          setStatus((current) => current === 'verifying' ? current : 'verifying')
        }
      } catch (reason) {
        polling.current = false
        setStatus('failed')
        setError(reason instanceof Error ? reason.message : 'Could not verify payment.')
        window.clearInterval(timer)
      }
    }, 3000)
    return () => window.clearInterval(timer)
  }, [getPaymentStatus, refreshOrders, status])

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
      setStatus('check_phone')
      polling.current = true
      await Promise.resolve()
      if (result.status === 'confirmed') {
        polling.current = false
        setStatus('confirmed')
        await refreshOrders()
      } else if (result.status === 'failed') {
        polling.current = false
        setStatus('failed')
      } else {
        setStatus('verifying')
      }
    } catch (reason) {
      setStatus('failed')
      setError(reason instanceof Error ? reason.message : 'The M-Pesa request could not be sent.')
    }
  }

  const step = status === 'idle' ? 0 : status === 'request_sent' ? 1 : status === 'check_phone' ? 2 : status === 'verifying' ? 3 : 4
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-primary/35 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="mpesa-title">
      <section className="paper-surface max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-b-none p-5 sm:rounded-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">M-Pesa checkout</p>
            <h2 id="mpesa-title" className="mt-1 font-display text-xl font-bold">{formatKes(amountKes)}</h2>
          </div>
          <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-control border border-line text-muted" aria-label="Close payment sheet">X</button>
        </div>
        <div className="mt-5 flex gap-1" aria-label={`Payment progress, step ${step} of 4`}>
          {[1, 2, 3, 4].map((item) => <span key={item} className={`h-1 flex-1 rounded-full ${item <= step ? 'bg-primary' : 'bg-line'}`} />)}
        </div>
        {status === 'idle' || status === 'failed' ? (
          <form onSubmit={submit} className="mt-5">
            <TextField id="mpesa-phone" label="M-Pesa phone number" type="tel" inputMode="tel" value={paymentPhone} onChange={(event) => setPaymentPhone(event.target.value)} />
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
            <p className="mt-1 text-sm text-muted">{status === 'check_phone' ? 'Enter your M-Pesa PIN only on your phone.' : 'Waiting for the real Daraja callback.'}</p>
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
