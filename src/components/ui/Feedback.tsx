import type { ReactNode } from 'react'
import { cn } from '@/lib/format'
import { Button } from '@/components/ui/Button'

export function Banner({
  tone = 'trust',
  title,
  children,
}: {
  tone?: 'trust' | 'alert'
  title?: string
  children: ReactNode
}) {
  return (
    <div className={cn('rounded-card px-4 py-3 text-sm leading-6', tone === 'trust' ? 'bg-trust text-ink' : 'bg-alert text-alert-ink')} role={tone === 'alert' ? 'alert' : 'status'}>
      {title ? <p className="font-medium">{title}</p> : null}
      <div className={title ? 'mt-1' : undefined}>{children}</div>
    </div>
  )
}

export function RetryBanner({
  title,
  message,
  retryLabel,
  loadingLabel,
  loading,
  onRetry,
}: {
  title: string
  message: string
  retryLabel: string
  loadingLabel: string
  loading: boolean
  onRetry: () => void
}) {
  return (
    <Banner tone="alert" title={title}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p>{message}</p>
        <Button variant="secondary" className="shrink-0" disabled={loading} onClick={onRetry}>
          {loading ? loadingLabel : retryLabel}
        </Button>
      </div>
    </Banner>
  )
}

export function EmptyState({ title, body, action, illustration }: { title: string; body: string; action?: ReactNode; illustration?: ReactNode }) {
  return (
    <div className="rounded-card border border-line bg-surface px-5 py-8 text-center shadow-card">
      {illustration ? <div className="mb-4 flex justify-center">{illustration}</div> : null}
      <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('skeleton', className)} />
}
