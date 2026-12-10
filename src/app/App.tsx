import { useEffect, type ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { ArrowUpRight, LogIn, Package, Search, ShoppingBag, Store, UserRound } from 'lucide-react'
import { AppStateProvider, useApp, useT } from '@/store/AppState'
import { FirebaseAuthProvider, useAuth } from '@/store/AuthState'
import {
  BuyerHome,
  CartPage,
  CheckoutPage,
  ExplorePage,
  OrderDetailPage,
  OrdersPage,
  ProductPage,
  ProfilePage,
  SignInPage,
  VendorProfilePage,
} from '@/app/BuyerPages'
import { RetryBanner } from '@/components/ui/Feedback'
import { VendorOverviewPage, VendorOrdersPage, VendorProductsPage, VendorEarningsPage, VendorAccountPage } from '@/app/VendorPages'
import { AdminOverviewPage, AdminVerificationPage, AdminListingsPage, AdminTransactionsPage, AdminDisputesPage, AdminUsersPage } from '@/app/OperationsPages'
import { formatUserFacingError } from '@/lib/errors'

type NavItem = { to: string; label: string; icon: typeof Store; end?: boolean }

const navigation: NavItem[] = [
  { to: '/', label: 'home', icon: Store, end: true },
  { to: '/explore', label: 'explore', icon: Search },
  { to: '/orders', label: 'orders', icon: Package },
  { to: '/profile', label: 'profile', icon: UserRound },
]

function RoleRequired({ children, roles }: { children: ReactNode; roles: Array<'buyer' | 'vendor' | 'operations'> }) {
  const { loading, user, role } = useAuth()
  const t = useT()
  const location = useLocation()
  if (loading) return <p role="status" className="p-6 text-center text-sm text-muted">{t('checkingSignIn')}</p>
  if (!user) return <SignInPage returnTo={location.pathname} />
  if (!role || !roles.includes(role)) return <Navigate to="/" replace />
  return children
}

function AuthRequired({ children }: { children: ReactNode }) {
  const { loading, user } = useAuth()
  const t = useT()
  const location = useLocation()
  if (loading) return <p role="status" className="p-6 text-center text-sm text-muted">{t('checkingSignIn')}</p>
  return user ? children : <SignInPage returnTo={location.pathname} />
}

function AppFrame() {
  const { cart, catalogError, catalogLoading, locale, refreshCatalog, setLocale } = useApp()
  const { loading: authLoading, user } = useAuth()
  const t = useT()
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <Link to="/" aria-label="DUKASURE home" className="shrink-0">
            <img src="/media/dukasure-logo.jpg" alt="DukaSure" className="h-9 w-auto sm:h-10" />
          </Link>
          <Link to="/explore" className="ml-auto hidden h-10 max-w-md flex-1 items-center gap-2 rounded-control border border-line bg-canvas px-3 text-sm text-muted sm:flex">
            <Search size={16} aria-hidden="true" />
            {t('searchPlaceholder')}
          </Link>
          <Link to="/cart" aria-label={`${t('cart')}: ${cartCount}`} className="relative grid h-11 w-11 place-items-center rounded-control border border-line text-ink hover:bg-soft">
            <ShoppingBag size={19} aria-hidden="true" />
            {cartCount ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">{cartCount}</span> : null}
          </Link>
          {!authLoading && !user ? (
            <Link to="/sign-in" aria-label={t('signIn')} className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-control px-2 text-sm font-medium text-primary hover:bg-trust sm:h-11 sm:border sm:border-line sm:px-3">
              <LogIn size={17} aria-hidden="true" />
              <span className="hidden sm:inline">{t('signIn')}</span>
            </Link>
          ) : null}
          <select
            aria-label={t('language')}
            value={locale}
            onChange={(event) => setLocale(event.target.value as 'en' | 'sw')}
            className="h-10 w-12 rounded-control border border-line bg-surface px-1 text-[11px] font-medium sm:h-11 sm:text-xs"
          >
            <option value="en">EN</option>
            <option value="sw">SW</option>
          </select>
        </div>
      </header>

      <div className="mx-auto max-w-7xl sm:px-6">
        <nav aria-label={t('buyer')} className="hidden items-center gap-2 px-4 py-3 sm:flex">
          {navigation.map((item) => <NavItemLink key={item.to} item={item} />)}
          <Link to="/cart" className="ml-auto inline-flex items-center gap-2 rounded-control px-3 py-2 text-sm font-medium text-primary hover:bg-trust">{t('cart')}<ArrowUpRight size={15} aria-hidden="true" /></Link>
        </nav>
        <main className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 sm:py-8 sm:pb-8">
          {catalogError ? (
            <RetryBanner
              title={t('marketplaceUnavailable')}
              message={formatUserFacingError(catalogError, t)}
              retryLabel={t('retry')}
              loadingLabel={t('retrying')}
              loading={catalogLoading}
              onRetry={() => void refreshCatalog()}
            />
          ) : null}
          <Outlet />
        </main>
      </div>

      <nav aria-label="Primary mobile navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface sm:hidden">
        {navigation.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] ${isActive ? 'text-primary' : 'text-muted'}`}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{t(item.label as Parameters<typeof t>[0])}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}

function NavItemLink({ item }: { item: NavItem }) {
  const Icon = item.icon
  const t = useT()
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) => `flex shrink-0 items-center gap-2 whitespace-nowrap rounded-control px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-trust text-primary' : 'text-muted hover:bg-soft hover:text-ink'}`}
    >
      <Icon size={17} aria-hidden="true" />
      {t(item.label as Parameters<typeof t>[0])}
    </NavLink>
  )
}

function RoutedApp() {
  return (
    <Routes>
      <Route element={<AppFrame />}>
        <Route path="/" element={<BuyerHome />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/products/:productId" element={<ProductPage />} />
        <Route path="/vendors/:vendorId" element={<VendorProfilePage />} />
        <Route path="/cart" element={<AuthRequired><CartPage /></AuthRequired>} />
        <Route path="/checkout" element={<AuthRequired><CheckoutPage /></AuthRequired>} />
        <Route path="/orders" element={<AuthRequired><OrdersPage /></AuthRequired>} />
        <Route path="/orders/:orderId" element={<AuthRequired><OrderDetailPage /></AuthRequired>} />
      <Route path="/profile" element={<AuthRequired><ProfilePage /></AuthRequired>} />
      <Route path="/sign-in" element={<><BuyerHome /><SignInPage returnTo="/" /></>} />
      <Route path="/vendor" element={<RoleRequired roles={['vendor']}><VendorOverviewPage /></RoleRequired>} />
      <Route path="/vendor/orders" element={<RoleRequired roles={['vendor']}><VendorOrdersPage /></RoleRequired>} />
      <Route path="/vendor/products" element={<RoleRequired roles={['vendor']}><VendorProductsPage /></RoleRequired>} />
      <Route path="/vendor/earnings" element={<RoleRequired roles={['vendor']}><VendorEarningsPage /></RoleRequired>} />
      <Route path="/vendor/account" element={<RoleRequired roles={['vendor']}><VendorAccountPage /></RoleRequired>} />
      <Route path="/admin" element={<RoleRequired roles={['operations']}><AdminOverviewPage /></RoleRequired>} />
      <Route path="/admin/verification" element={<RoleRequired roles={['operations']}><AdminVerificationPage /></RoleRequired>} />
      <Route path="/admin/listings" element={<RoleRequired roles={['operations']}><AdminListingsPage /></RoleRequired>} />
      <Route path="/admin/transactions" element={<RoleRequired roles={['operations']}><AdminTransactionsPage /></RoleRequired>} />
      <Route path="/admin/disputes" element={<RoleRequired roles={['operations']}><AdminDisputesPage /></RoleRequired>} />
      <Route path="/admin/users" element={<RoleRequired roles={['operations']}><AdminUsersPage /></RoleRequired>} />
      <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export function App() {
  return (
    <FirebaseAuthProvider>
      <AppStateProvider>
        <BrowserRouter>
          <RoutedApp />
        </BrowserRouter>
      </AppStateProvider>
    </FirebaseAuthProvider>
  )
}
