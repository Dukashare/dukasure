import { BadgeCheck } from 'lucide-react'
import type { Vendor } from '@/data/catalog'
import { useApp, useT } from '@/store/AppState'

export function VerifiedMark({ compact = false }: { compact?: boolean }) {
  const t = useT()
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-trust/80 px-2 py-1 text-xs font-medium text-primary ring-1 ring-white/70">
      <BadgeCheck size={14} aria-hidden="true" />
      {compact ? t('verified') : t('verifiedSeller')}
    </span>
  )
}

export function PendingMark() {
  const t = useT()
  return <span className="inline-flex rounded-full border border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)] px-2 py-1 text-xs font-medium text-gold-ink">{t('pendingReview')}</span>
}

export function TrustScore({ score }: { score: number }) {
  const t = useT()
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)] px-2 py-1 text-xs font-medium text-gold-ink">
      {t('trustScore')}
      <span className="font-display tabular-nums">{score}</span>
    </span>
  )
}

export function VendorMarks({ vendor, compact = false }: { vendor: Vendor; compact?: boolean }) {
  const { vendors } = useApp()
  if ((vendors[vendor.id]?.status ?? vendor.status) !== 'verified') return <PendingMark />
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <VerifiedMark compact={compact} />
      {vendor.trustScore != null && !compact ? <TrustScore score={vendor.trustScore} /> : null}
    </span>
  )
}
