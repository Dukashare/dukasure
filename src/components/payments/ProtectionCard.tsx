import { ShieldCheck } from 'lucide-react'
import { Price } from '@/components/commerce/Price'
import { useT } from '@/store/AppState'
import { cn } from '@/lib/format'

export function ProtectionCard({ amount, compact = false }: { amount?: number; compact?: boolean }) {
  const t = useT()
  return (
    <section className={cn('rounded-card bg-trust p-4', compact && 'p-3.5')}>
      <div className="flex items-center gap-2 text-primary">
        <ShieldCheck size={18} aria-hidden="true" />
        <h2 className="text-sm font-medium">{t('paymentProtection')}</h2>
      </div>
      {amount != null ? (
        <>
          <p className="mt-4 text-sm text-muted">{t('fundsHeld')}</p>
          <div className="mt-1">
            <Price amount={amount} size="lg" />
          </div>
          <p className="mt-3 text-sm leading-6">{t('heldBody')}</p>
        </>
      ) : (
        <p className="mt-2 text-sm leading-6">{t('protectionBody')}</p>
      )}
      <p className="mt-3 inline-flex rounded-full border border-primary/15 bg-surface px-2.5 py-1 text-xs font-medium text-primary">
        {t('protectedTransaction')}
      </p>
    </section>
  )
}
