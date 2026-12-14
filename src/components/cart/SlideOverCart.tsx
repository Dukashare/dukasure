import { Link } from 'react-router-dom'
import { Minus, Plus, X } from 'lucide-react'
import { useApp, useLocaleText } from '@/store/AppState'
import { formatKes } from '@/lib/format'
import { DoodleEmptyCart } from '@/components/doodles'

export function SlideOverCart({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { cart, products, deliveryKes, setCartQuantity, removeFromCart } = useApp()
  const text = useLocaleText()
  const lines = cart.map((line) => ({ ...line, product: products.find((item) => item.id === line.productId) })).filter((line) => line.product)
  const subtotal = lines.reduce((sum, line) => sum + (line.product?.priceKes ?? 0) * line.quantity, 0)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <button type="button" aria-label="Close cart" onClick={onClose} className="absolute inset-0 bg-primary/35" />
      <aside className="absolute right-0 top-0 flex h-dvh w-full max-w-md flex-col bg-surface shadow-card">
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-display text-lg font-bold">Cart</h2>
          <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-control border border-line" aria-label="Close cart"><X size={18} /></button>
        </header>
        <div className="flex-1 overflow-y-auto p-4">
          {!lines.length ? <div className="py-12 text-center"><DoodleEmptyCart className="mx-auto mb-3 text-primary" /><p className="font-semibold">Your cart is empty</p></div> : (
            <div className="space-y-3">
              {lines.map(({ product, quantity }) => product ? (
                <div key={product.id} className="flex gap-3 rounded-card border border-line p-3">
                  <img src={product.image} alt="" className="h-20 w-20 rounded-control object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{text(product.name)}</p>
                    <p className="mt-1 text-sm tabular-nums">{formatKes(product.priceKes)}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setCartQuantity(product.id, quantity - 1)} className="grid h-9 w-9 place-items-center rounded-control border border-line disabled:opacity-40"><Minus size={15} /></button>
                      <span className="min-w-7 text-center tabular-nums">{quantity}</span>
                      <button type="button" aria-label="Increase quantity" disabled={quantity >= product.stock} onClick={() => setCartQuantity(product.id, quantity + 1)} className="grid h-9 w-9 place-items-center rounded-control border border-line disabled:opacity-40"><Plus size={15} /></button>
                      <button type="button" onClick={() => removeFromCart(product.id)} className="ml-auto text-xs text-alert-ink">Remove</button>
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
            <Link to="/checkout" onClick={onClose} className="tactile-btn mt-4 flex h-[52px] w-full items-center justify-center rounded-control bg-primary px-4 font-semibold text-white">Checkout with M-Pesa</Link>
          </footer>
        ) : null}
      </aside>
    </div>
  )
}
