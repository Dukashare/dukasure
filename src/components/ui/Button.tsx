import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/format'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
}

export function Button({ variant = 'primary', className, type = 'button', ...props }: Props) {
  return (
    <button
      type={type}
      className={cn(
        'tactile-btn inline-flex h-[52px] items-center justify-center rounded-control px-4 text-[15px] font-medium disabled:cursor-not-allowed disabled:opacity-40',
        variant === 'primary' && 'bg-primary text-white active:bg-primary-pressed',
        variant === 'secondary' && 'border border-line bg-surface text-ink',
        variant === 'ghost' && 'h-11 text-primary',
        variant === 'danger' && 'bg-alert text-alert-ink',
        className,
      )}
      {...props}
    />
  )
}
