import { Minus, Plus } from 'lucide-react'

export function VariantMOQSelector({
  stock,
  moq = 1,
  quantity,
  unitKes,
  onQuantityChange,
}: {
  stock: number
  moq?: number
  quantity: number
  unitKes: number
  onQuantityChange: (quantity: number) => void
}) {
  const valid = quantity >= moq && quantity <= stock
  return (
    <div className="rounded-card border border-line bg-canvas p-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Minimum order</p>
          <p className="mt-1 text-sm text-muted">{moq} unit{moq === 1 ? '' : 's'} · {stock} available</p>
        </div>
        <div className="flex items-center rounded-control border border-line bg-surface p-1">
          <button type="button" aria-label="Decrease batch quantity" disabled={quantity <= moq} onClick={() => onQuantityChange(quantity - 1)} className="grid h-9 w-9 place-items-center disabled:opacity-40"><Minus size={16} /></button>
          <span className="min-w-8 text-center font-semibold tabular-nums">{quantity}</span>
          <button type="button" aria-label="Increase batch quantity" disabled={quantity >= stock} onClick={() => onQuantityChange(quantity + 1)} className="grid h-9 w-9 place-items-center disabled:opacity-40"><Plus size={16} /></button>
        </div>
      </div>
      <div className="mt-3 flex justify-between border-t border-line pt-3 text-sm">
        <span className={valid ? 'text-muted' : 'text-alert-ink'}>{valid ? 'Batch total' : 'Quantity outside MOQ or stock'}</span>
        <strong className="tabular-nums">KES {(unitKes * quantity).toLocaleString('en-KE')}</strong>
      </div>
    </div>
  )
}
