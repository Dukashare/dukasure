import { useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { ArrowUpRight, LogIn, Package, Search, ShieldCheck, ShoppingBag, Store, UserRound } from 'lucide-react'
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
import { AdminOverviewPage, AdminVerificationPage, AdminListingsPage, AdminProductGradesPage, AdminTransactionsPage, AdminDisputesPage, AdminUsersPage } from '@/app/OperationsPages'
import { formatUserFacingError } from '@/lib/errors'
import { FloatingUtilityBar } from '@/components/navigation/FloatingUtilityBar'
import { SlideOverCart } from '@/components/cart/SlideOverCart'
import { AIAssistant } from '@/components/ai/AIAssistant'
import { ThemePreferenceControl } from '@/components/ui/ThemePreferenceControl'

type NavItem = { to: string; label: string; icon: typeof Store; end?: boolean }

const navigation: NavItem[] = [
  { to: '/', label: 'home', icon: Store, end: true },
  { to: '/explore', label: 'explore', icon: Search },
  { to: '/orders', label: 'orders', icon: Package },
  { to: '/profile', label: 'profile', icon: UserRound },
]

function RoleRequired({ children, roles }: { children: ReactNode; roles: Array<'buyer' | 'vendor' | 'operations'> }) {
  const { loading, user, role, roleLoadFailed, retryRoleLoad } = useAuth()
  const t = useT()
  const location = useLocation()
  if (loading) return <p role="status" className="p-6 text-center text-sm text-muted">{t('checkingSignIn')}</p>
  if (!user) return <SignInPage returnTo={location.pathname} />
  if (roleLoadFailed) {
    return (
      <div role="alert" className="mx-auto max-w-xl rounded-card border border-alert-line bg-alert p-5 text-sm">
        <p className="font-semibold text-alert-ink">We could not verify your account permissions.</p>
        <p className="mt-1 text-alert-ink">No access decision was made. Check your connection and try again.</p>
        <button type="button" className="mt-3 min-h-11 rounded-control bg-surface px-4 font-semibold text-primary" onClick={() => void retryRoleLoad()}>
          Retry permission check
        </button>
      </div>
    )
  }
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
  const { loading: authLoading, user, role } = useAuth()
  const t = useT()
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0)
  const [cartOpen, setCartOpen] = useState(false)
  const location = useLocation()
  const isVendorArea = location.pathname.startsWith('/vendor')
  const isAdminArea = location.pathname.startsWith('/admin')

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="glass-header sticky top-0 z-30 border-b border-line">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:gap-3 sm:px-6 sm:py-2.5">
          <Link to="/" aria-label="DUKASURE home" className="shrink-0">
            <img src="/media/dukasure-logo.jpg" alt="DukaSure" className="h-9 w-auto sm:h-10" />
          </Link>
          <Link to="/explore" className="ml-auto hidden h-10 max-w-md flex-1 items-center gap-2 rounded-control border border-line bg-canvas px-3 text-sm text-muted sm:flex">
            <Search size={16} aria-hidden="true" />
            {t('searchPlaceholder')}
          </Link>
          {!isVendorArea && role === 'vendor' ? (
            <Link to="/vendor" className="tactile-btn hidden h-11 items-center gap-2 rounded-control bg-brand px-3 text-sm font-semibold text-on-brand sm:inline-flex" aria-label="Open vendor dashboard">
              <Store size={17} aria-hidden="true" />
              Vendor dashboard
            </Link>
          ) : null}
          {!isAdminArea && role === 'operations' ? (
            <Link to="/admin" className="tactile-btn hidden h-11 items-center gap-2 rounded-control bg-brand px-3 text-sm font-semibold text-on-brand sm:inline-flex" aria-label="Open admin dashboard">
              <ShieldCheck size={17} aria-hidden="true" />
              Admin dashboard
            </Link>
          ) : null}
          {!isVendorArea && role === 'vendor' ? (
            <Link to="/vendor" className="grid h-11 w-11 shrink-0 place-items-center rounded-control border border-primary text-primary sm:hidden" aria-label="Open vendor dashboard">
              <Store size={19} aria-hidden="true" />
            </Link>
          ) : null}
          {!isAdminArea && role === 'operations' ? (
            <Link to="/admin" className="grid h-11 w-11 shrink-0 place-items-center rounded-control border border-primary text-primary sm:hidden" aria-label="Open admin dashboard">
              <ShieldCheck size={19} aria-hidden="true" />
            </Link>
          ) : null}
          <button type="button" onClick={() => setCartOpen(true)} aria-label={`${t('cart')}: ${cartCount}`} className="relative grid h-11 w-11 place-items-center rounded-control border border-line text-ink hover:bg-soft">
            <ShoppingBag size={19} aria-hidden="true" />
            {cartCount ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-on-brand">{cartCount}</span> : null}
          </button>
          <ThemePreferenceControl />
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
            className="h-10 w-12 rounded-control border border-line bg-input px-1 text-[11px] font-medium sm:h-11 sm:text-xs"
          >
            <option value="en">EN</option>
            <option value="sw">SW</option>
          </select>
        </div>
      </header>

      <div className="mx-auto max-w-7xl sm:px-6">
        <nav aria-label={t('buyer')} className="hidden items-center gap-2 px-4 py-3 sm:flex">
          {navigation.map((item) => <NavItemLink key={item.to} item={item} />)}
          {role === 'vendor' && !isVendorArea ? <Link to="/vendor" className="ml-1 inline-flex items-center gap-2 rounded-control border border-line px-3 py-2 text-sm font-medium text-primary hover:bg-trust"><Store size={17} aria-hidden="true" />Vendor dashboard</Link> : null}
          {role === 'operations' && !isAdminArea ? <Link to="/admin" className="ml-1 inline-flex items-center gap-2 rounded-control border border-line px-3 py-2 text-sm font-medium text-primary hover:bg-trust"><ShieldCheck size={17} aria-hidden="true" />Admin dashboard</Link> : null}
          <Link to="/cart" className="ml-auto inline-flex items-center gap-2 rounded-control px-3 py-2 text-sm font-medium text-primary hover:bg-trust">{t('cart')}<ArrowUpRight size={15} aria-hidden="true" /></Link>
        </nav>
        {isVendorArea ? (
          <nav aria-label="Vendor dashboard navigation" className="scroll-row mx-4 mb-2 flex gap-2 overflow-x-auto border-b border-line pb-3 sm:mx-6">
            {[
              ['/vendor', 'Overview'],
              ['/vendor/orders', 'Orders'],
              ['/vendor/products', 'Products'],
              ['/vendor/earnings', 'Earnings'],
              ['/vendor/account', 'Account'],
            ].map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/vendor'} className={({ isActive }) => `min-h-11 shrink-0 rounded-control px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand text-on-brand' : 'border border-line bg-surface text-muted hover:text-primary'}`}>{label}</NavLink>
            ))}
          </nav>
        ) : null}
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

      <FloatingUtilityBar />
      <SlideOverCart open={cartOpen} onClose={() => setCartOpen(false)} />
      <AIAssistant />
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
      <Route path="/admin/product-grades" element={<RoleRequired roles={['operations']}><AdminProductGradesPage /></RoleRequired>} />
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
