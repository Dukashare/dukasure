import { formatKes } from '@/lib/format'
import { cn } from '@/lib/format'

export function Price({ amount, size = 'md' }: { amount: number; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <p
      className={cn(
        'font-display font-semibold tabular-nums tracking-tight',
        size === 'lg' && 'text-[32px] leading-none',
        size === 'md' && 'text-base',
        size === 'sm' && 'text-[15px]',
      )}
    >
      {formatKes(amount)}
    </p>
  )
}
