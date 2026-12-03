import { cn } from '@/lib/format'

type Props = {
  selected?: boolean
  children: string
  onClick: () => void
}

export function Chip({ selected, children, onClick }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'h-10 shrink-0 rounded-full px-4 text-sm font-medium',
        selected ? 'bg-primary text-white' : 'border border-line bg-surface text-ink',
      )}
    >
      {children}
    </button>
  )
}
