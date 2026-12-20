import { useEffect, useRef, type ReactNode } from 'react'
import { useT } from '@/store/AppState'

export function Dialog({
  title,
  children,
  onClose,
}: {
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const t = useT()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (!node.open) node.showModal()
    function onCancel(event: Event) {
      event.preventDefault()
      onClose()
    }
    node.addEventListener('cancel', onCancel)
    return () => node.removeEventListener('cancel', onCancel)
  }, [onClose])

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      className="glass-panel max-h-[90dvh] w-[min(100%-2.5rem,400px)] overflow-y-auto rounded-card border border-line bg-canvas p-5 text-ink shadow-card backdrop:bg-overlay/40"
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
    >
      <h2 id="dialog-title" className="font-display text-xl font-semibold tracking-tight">
        {title}
      </h2>
      <div className="mt-3 text-sm leading-6">{children}</div>
      <button type="button" className="sr-only" onClick={onClose}>
        {t('close')}
      </button>
    </dialog>
  )
}
