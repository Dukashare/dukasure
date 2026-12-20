import { Link } from 'react-router-dom'
import { Minus, Plus, X } from 'lucide-react'
import { useApp, useLocaleText } from '@/store/AppState'
import { formatKes } from '@/lib/format'
import { DoodleEmptyCart } from '@/components/doodles'

export function SlideOverCart({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { cart, products, deliveryKes, setCartQuantity, removeFromCart } = useApp()
  const text = useLocaleText()
  const lines = cart.map((line) => {
    const product = products.find((item) => item.id === line.productId)
    return { ...line, product, grade: product?.qualityGrades?.find((grade) => grade.id === line.gradeId) }
  }).filter((line) => line.product)
  const subtotal = lines.reduce((sum, line) => sum + (line.gradeId && !line.grade ? 0 : (line.grade?.priceKes ?? line.product?.priceKes ?? 0) * line.quantity), 0)
  const unavailableGrade = lines.some((line) => Boolean(line.gradeId && !line.grade))
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <button type="button" aria-label="Close cart" onClick={onClose} className="absolute inset-0 bg-overlay/35" />
      <aside className="glass-panel glass-panel-mobile-solid absolute inset-x-0 bottom-0 top-auto flex h-[min(90dvh,720px)] w-full flex-col rounded-t-3xl bg-surface shadow-card sm:inset-y-0 sm:left-auto sm:right-0 sm:top-0 sm:h-dvh sm:max-w-md sm:rounded-none">
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-display text-lg font-bold">Cart</h2>
          <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-control border border-line" aria-label="Close cart"><X size={18} /></button>
        </header>
        <div className="flex-1 overflow-y-auto p-4">
          {!lines.length ? <div className="py-12 text-center"><DoodleEmptyCart className="mx-auto mb-3 text-primary" /><p className="font-semibold">Your cart is empty</p></div> : (
            <div className="space-y-3">
              {lines.map(({ product, grade, gradeId, quantity }) => product ? (
                <div key={`${product.id}:${gradeId ?? 'base'}`} className="glass-panel flex gap-3 rounded-2xl border border-line p-3">
                  <img src={product.image} alt="" className="h-20 w-20 rounded-control object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{text(product.name)}</p>
                    <p className="mt-1 text-sm tabular-nums">{gradeId && !grade ? 'Unavailable' : formatKes(grade?.priceKes ?? product.priceKes)}</p>
                    {grade ? <p className="mt-1 text-xs text-muted">Grade: {grade.name} · MOQ {grade.minimumOrderQuantity}</p> : null}
                    {gradeId && !grade ? <p role="alert" className="mt-1 text-xs text-alert-ink">This grade is unavailable. Remove it and select another.</p> : null}
                    <div className="mt-2 flex items-center gap-2">
                      <button type="button" aria-label="Decrease quantity" disabled={Boolean(gradeId && !grade) || quantity <= (grade?.minimumOrderQuantity ?? 1)} onClick={() => setCartQuantity(product.id, quantity - 1, gradeId)} className="grid h-9 w-9 place-items-center rounded-control border border-line disabled:opacity-40"><Minus size={15} /></button>
                      <span className="min-w-7 text-center tabular-nums">{quantity}</span>
                      <button type="button" aria-label="Increase quantity" disabled={Boolean(gradeId && !grade) || quantity >= (grade ? Math.min(grade.stock, 100) : product.stock)} onClick={() => setCartQuantity(product.id, quantity + 1, gradeId)} className="grid h-9 w-9 place-items-center rounded-control border border-line disabled:opacity-40"><Plus size={15} /></button>
                      <button type="button" onClick={() => removeFromCart(product.id, gradeId)} className="ml-auto text-xs text-alert-ink">Remove</button>
                    </div>
                  </div>
                </div>
              ) : null)}
            </div>
          )}
        </div>
        {lines.length ? (
          <footer className="paper-surface border-x-0 border-b-0 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="flex justify-between text-sm"><span>Subtotal</span><span className="tabular-nums">{formatKes(subtotal)}</span></div>
            <div className="mt-2 flex justify-between text-sm"><span>Delivery</span><span className="tabular-nums">{formatKes(deliveryKes)}</span></div>
            <div className="mt-3 flex justify-between border-t border-line pt-3 font-bold"><span>Total</span><span className="tabular-nums">{formatKes(subtotal + deliveryKes)}</span></div>
            {unavailableGrade ? <p className="mt-4 text-sm text-alert-ink">Remove unavailable grades before checkout.</p> : <Link to="/checkout" onClick={onClose} className="tactile-btn mt-4 flex h-[52px] w-full items-center justify-center rounded-control bg-brand px-4 font-semibold text-on-brand">Checkout with M-Pesa</Link>}
          </footer>
        ) : null}
      </aside>
    </div>
  )
}
