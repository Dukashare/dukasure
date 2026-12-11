import { Link, useLocation } from 'react-router-dom'
import { Heart, Package, ShoppingBag } from 'lucide-react'
import { useApp } from '@/store/AppState'

export function FloatingUtilityBar() {
  const { cart } = useApp()
  const location = useLocation()
  const cartCount = cart.reduce((s, l) => s + l.quantity, 0)
  const hide = location.pathname.startsWith('/checkout') || location.pathname.startsWith('/sign-in')
  if (hide) return null
  return (
    <nav className="floating-bar sm:hidden" aria-label="Quick actions">
      <div className="mx-auto flex max-w-md items-center justify-around px-4 py-2">
        <Link to="/cart" className="flex flex-col items-center gap-0.5 text-xs text-muted">
          <span className="relative">
            <ShoppingBag size={20} />
            {cartCount ? <span className="cart-pop absolute -right-2 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">{cartCount}</span> : null}
          </span>
          Cart
        </Link>
        <Link to="/profile" className="flex flex-col items-center gap-0.5 text-xs text-muted">
          <Heart size={20} />
          Saved
        </Link>
        <Link to="/orders" className="flex flex-col items-center gap-0.5 text-xs text-muted">
          <Package size={20} />
          Track
        </Link>
      </div>
    </nav>
  )
}
