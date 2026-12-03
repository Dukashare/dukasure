import type { ReactNode } from 'react'
import { cn } from '@/lib/format'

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

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-card border border-line bg-surface px-5 py-8 text-center shadow-card">
      <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse bg-trust', className)} />
}
