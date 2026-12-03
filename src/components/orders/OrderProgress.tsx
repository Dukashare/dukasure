import type { OrderStatus } from '@/domain/orderState'
import { useT } from '@/store/AppState'
import { cn } from '@/lib/format'

const steps = ['paid', 'preparing', 'outForDelivery', 'delivered'] as const

export function progressIndex(status: OrderStatus) {
  switch (status) {
    case 'funds_held':
    case 'payment_confirmed':
      return 0
    case 'preparing':
      return 1
    case 'out_for_delivery':
      return 2
    case 'delivered':
      return 3
    case 'released':
      return 4
    default:
      return -1
  }
}

export function OrderProgress({ status }: { status: OrderStatus }) {
  const t = useT()
  const current = progressIndex(status)
  const details = [
    t('paidDetail'),
    status === 'funds_held' ? t('waitingVendor') : t('preparingDetail'),
    t('outDetail'),
    status === 'released' ? t('releasedDetail') : t('deliveredDetail'),
  ]

  return (
    <ol aria-label={t('orders')}>
      {steps.map((step, index) => {
        const done = current > index
        const active = current === index
        const last = index === steps.length - 1
        return (
          <li key={step} className="grid grid-cols-[28px_1fr] gap-3" aria-current={active ? 'step' : undefined}>
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'grid h-7 w-7 place-items-center rounded-full text-xs font-semibold tabular-nums',
                  done && 'bg-primary text-white',
                  active && 'bg-accent text-ink',
                  !done && !active && 'border border-line bg-surface text-muted',
                )}
              >
                {index + 1}
              </span>
              {!last ? <span className={cn('mt-1 w-px flex-1', done ? 'bg-primary' : 'bg-line')} /> : null}
            </div>
            <div className={cn(!last && 'pb-5')}>
              <p className="font-medium">{t(step)}</p>
              <p className="text-sm text-muted">{details[index]}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
