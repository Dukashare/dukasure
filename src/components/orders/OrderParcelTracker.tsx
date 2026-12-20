import { DoodleAsset } from '@/components/doodles'

export function OrderParcelTracker({ status }: { status: string }) {
  const states = [
    { key: 'pending_payment', label: 'Order Placed' },
    { key: 'payment_confirmed', label: 'Payment Confirmed' },
    { key: 'preparing', label: 'Processing' },
    { key: 'out_for_delivery', label: 'Dispatched' },
    { key: 'delivered', label: 'Delivered' },
  ]
  const supportedIndex = states.findIndex((item) => item.key === status)
  if (supportedIndex < 0) return null
  return (
    <div className="relative" aria-label="Order parcel tracker">
      <ol className="grid grid-cols-5 gap-1">
        {states.map((item, index) => (
          <li key={item.key} className="min-w-0 text-center">
              <span className={`mx-auto grid h-8 w-8 place-items-center rounded-full border ${index === supportedIndex ? 'border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)] text-gold-ink' : index < supportedIndex ? 'border-brand bg-brand text-on-brand' : 'border-line bg-surface text-muted'}`}>
              {index === supportedIndex ? <DoodleAsset kind={index + 20} size={18} className="text-gold-ink" /> : <span className="text-xs">{index + 1}</span>}
            </span>
            <span className="mt-2 block text-[10px] leading-4 text-muted sm:text-xs">{item.label}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
