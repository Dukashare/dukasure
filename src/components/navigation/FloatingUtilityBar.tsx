import { NavLink, useLocation } from 'react-router-dom'
import { Heart, Package, Search, ShieldCheck, ShoppingBag, Store, UserRound } from 'lucide-react'
import { useApp } from '@/store/AppState'
import { useAuth } from '@/store/AuthState'

export function FloatingUtilityBar() {
  const { cart } = useApp()
  const { role, user } = useAuth()
  const location = useLocation()
  const cartCount = cart.reduce((s, l) => s + l.quantity, 0)
  const hide = location.pathname.startsWith('/checkout') || location.pathname.startsWith('/sign-in')
  if (hide || !user) return null
  return (
    <nav className="floating-bar lg:hidden" aria-label="Quick actions">
      <div className="mx-auto flex max-w-md items-center justify-around px-4 py-2">
        {role === 'vendor' ? (
          <NavLink to="/vendor" end className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}>
            <Store size={20} />
            Dashboard
          </NavLink>
        ) : role === 'operations' ? (
          <NavLink to="/admin" end className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}>
            <ShieldCheck size={20} />
            Admin
          </NavLink>
        ) : (
          <NavLink to="/cart" className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}>
            <span className="relative">
              <ShoppingBag size={20} />
              {cartCount ? <span className="cart-pop absolute -right-2 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[9px] font-bold text-on-brand">{cartCount}</span> : null}
            </span>
            Cart
          </NavLink>
        )}
        {role === 'vendor' ? (
          <>
            <NavLink to="/vendor/products" className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}>
              <ShoppingBag size={20} />
              Products
            </NavLink>
            <NavLink to="/vendor/orders" className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}>
              <Package size={20} />
              Orders
            </NavLink>
            <NavLink to="/vendor/account" className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}>
              <Heart size={20} />
              Account
            </NavLink>
          </>
        ) : role === 'operations' ? (
          <>
            <NavLink to="/admin/listings" className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}><ShoppingBag size={20} />Listings</NavLink>
            <NavLink to="/admin/transactions" className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}><Package size={20} />Orders</NavLink>
            <NavLink to="/admin/users" className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}><UserRound size={20} />Users</NavLink>
          </>
        ) : (
          <>
            <NavLink to="/explore" className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}>
              <Search size={20} />
              Explore
            </NavLink>
            <NavLink to="/profile" className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}>
              <Heart size={20} />
              Saved
            </NavLink>
            <NavLink to="/orders" className={({ isActive }) => `relative flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-primary' : 'text-muted'}`}>
              <Package size={20} />
              Track
            </NavLink>
          </>
        )}
      </div>
    </nav>
  )
}
