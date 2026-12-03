import { useRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/format'

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
}

export function TextField({ label, error, id, className, ...props }: FieldProps) {
  const fieldId = id ?? props.name
  return (
    <label className="block" htmlFor={fieldId}>
      <span className="mb-2 block text-sm font-medium">{label}</span>
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        className={cn(
          'h-[52px] w-full rounded-control border bg-surface px-4 outline-none',
          error ? 'border-alert-ink' : 'border-line',
          className,
        )}
        {...props}
      />
      {error ? <span className="mt-1.5 block text-sm text-alert-ink">{error}</span> : null}
    </label>
  )
}

type OtpProps = {
  length?: number
  value: string
  onChange: (value: string) => void
  label: string
  invalid?: boolean
}

export function OtpInput({ length = 4, value, onChange, label, invalid }: OtpProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([])
  const chars = Array.from({ length }, (_, index) => value[index] ?? '')

  function write(next: string) {
    onChange(next.replace(/\D/g, '').slice(0, length))
  }

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex gap-2">
        {chars.map((char, index) => (
          <input
            key={index}
            ref={(node) => {
              refs.current[index] = node
            }}
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`${label} ${index + 1}`}
            maxLength={length}
            value={char}
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, '')
              if (digits.length > 1) {
                write(value.slice(0, index) + digits)
                refs.current[Math.min(index + digits.length, length - 1)]?.focus()
                return
              }
              const next = `${value.slice(0, index)}${digits}${value.slice(index + 1)}`.slice(0, length)
              write(next)
              if (digits && index < length - 1) refs.current[index + 1]?.focus()
            }}
            onKeyDown={(event) => {
              if (event.key === 'Backspace' && !chars[index] && index > 0) {
                refs.current[index - 1]?.focus()
              }
            }}
            className={cn(
              'h-[52px] w-12 rounded-control border bg-surface text-center font-display text-xl font-semibold tabular-nums outline-none',
              invalid ? 'border-alert-ink' : 'border-line',
            )}
          />
        ))}
      </div>
    </fieldset>
  )
}
