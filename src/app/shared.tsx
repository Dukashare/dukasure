import type { ReactNode } from 'react'
import { AlertCircle, BadgeCheck, ShieldCheck } from 'lucide-react'
import { cn, formatWhen } from '@/lib/format'
import { useApp } from '@/store/AppState'

export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? <p className="text-xs font-semibold uppercase tracking-wide text-primary">{eyebrow}</p> : null}
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('glass-panel rounded-card border border-line bg-surface p-4 shadow-card sm:p-5', className)}>{children}</section>
}

export function StatCard({ label, value, detail, icon: Icon }: {
  label: string
  value: string
  detail?: string
  icon?: typeof ShieldCheck
}) {
  return (
    <Panel className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">{value}</p>
        </div>
        {Icon ? <span className="rounded-full bg-trust p-2 text-primary"><Icon size={18} aria-hidden="true" /></span> : null}
      </div>
      {detail ? <p className="mt-2 text-xs text-muted">{detail}</p> : null}
    </Panel>
  )
}

export function StatePill({ children, tone = 'neutral' }: {
  children: ReactNode
  tone?: 'neutral' | 'success' | 'warning' | 'error' | 'info'
}) {
  const tones = {
    neutral: 'bg-soft text-muted',
    success: 'bg-success-surface text-success',
    warning: 'bg-warning-surface text-warning',
    error: 'bg-alert text-alert-ink',
    info: 'bg-info-surface text-info',
  }
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium', tones[tone])}>{children}</span>
}

export function DemoNotice({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-control border border-warning bg-warning-surface px-3 py-2.5 text-xs leading-5 text-warning">
      <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  )
}

export function TrustNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-control bg-trust p-3 text-sm leading-6 text-primary">
      <ShieldCheck size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  )
}

export function VerifiedBadge({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center gap-1 text-xs font-medium text-primary"><BadgeCheck size={14} aria-hidden="true" />{children}</span>
}

export function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor: string }) {
  return <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">{children}</label>
}

export function useDateFormatter() {
  const { locale } = useApp()
  return (value: string) => formatWhen(value, locale)
}
