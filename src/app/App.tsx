import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, LogIn, LogOut, Menu, Package, Search, ShieldCheck, ShoppingBag, Store, UserRound, X } from 'lucide-react'
import { AppStateProvider, useApp, useT } from '@/store/AppState'
import { FirebaseAuthProvider, useAuth } from '@/store/AuthState'
import { RetryBanner } from '@/components/ui/Feedback'
import { formatUserFacingError } from '@/lib/errors'
import { FloatingUtilityBar } from '@/components/navigation/FloatingUtilityBar'
import { SlideOverCart } from '@/components/cart/SlideOverCart'
import { AIAssistant } from '@/components/ai/AIAssistant'
import { OnboardingTour } from '@/components/onboarding/OnboardingTour'
import { localeOptions, type Locale } from '@/locales'
import { DISPLAY_CURRENCY_KEY, readDisplayCurrency, type DisplayCurrency } from '@/lib/format'

const BuyerHome = lazy(() => import('@/app/BuyerPages').then((module) => ({ default: module.BuyerHome })))
const ExplorePage = lazy(() => import('@/app/BuyerPages').then((module) => ({ default: module.ExplorePage })))
const ProductPage = lazy(() => import('@/app/BuyerPages').then((module) => ({ default: module.ProductPage })))
const VendorProfilePage = lazy(() => import('@/app/BuyerPages').then((module) => ({ default: module.VendorProfilePage })))
const CartPage = lazy(() => import('@/app/BuyerPages').then((module) => ({ default: module.CartPage })))
const CheckoutPage = lazy(() => import('@/app/BuyerPages').then((module) => ({ default: module.CheckoutPage })))
const OrdersPage = lazy(() => import('@/app/BuyerPages').then((module) => ({ default: module.OrdersPage })))
const DisputesPage = lazy(() => import('@/app/BuyerPages').then((module) => ({ default: module.DisputesPage })))
const OrderDetailPage = lazy(() => import('@/app/BuyerPages').then((module) => ({ default: module.OrderDetailPage })))
const ProfilePage = lazy(() => import('@/app/BuyerPages').then((module) => ({ default: module.ProfilePage })))
const SignInPage = lazy(() => import('@/app/BuyerPages').then((module) => ({ default: module.SignInPage })))
const VendorOverviewPage = lazy(() => import('@/app/VendorPages').then((module) => ({ default: module.VendorOverviewPage })))
const VendorOrdersPage = lazy(() => import('@/app/VendorPages').then((module) => ({ default: module.VendorOrdersPage })))
const VendorProductsPage = lazy(() => import('@/app/VendorPages').then((module) => ({ default: module.VendorProductsPage })))
const VendorEarningsPage = lazy(() => import('@/app/VendorPages').then((module) => ({ default: module.VendorEarningsPage })))
const VendorAccountPage = lazy(() => import('@/app/VendorPages').then((module) => ({ default: module.VendorAccountPage })))
const AdminOverviewPage = lazy(() => import('@/app/OperationsPages').then((module) => ({ default: module.AdminOverviewPage })))
const AdminVerificationPage = lazy(() => import('@/app/OperationsPages').then((module) => ({ default: module.AdminVerificationPage })))
const AdminListingsPage = lazy(() => import('@/app/OperationsPages').then((module) => ({ default: module.AdminListingsPage })))
const AdminProductGradesPage = lazy(() => import('@/app/OperationsPages').then((module) => ({ default: module.AdminProductGradesPage })))
const AdminTransactionsPage = lazy(() => import('@/app/OperationsPages').then((module) => ({ default: module.AdminTransactionsPage })))
const AdminDisputesPage = lazy(() => import('@/app/OperationsPages').then((module) => ({ default: module.AdminDisputesPage })))
const AdminUsersPage = lazy(() => import('@/app/OperationsPages').then((module) => ({ default: module.AdminUsersPage })))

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
  if (!user) return <SignInPage returnTo={`${location.pathname}${location.search}${location.hash}`} />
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
  return user ? children : <SignInPage returnTo={`${location.pathname}${location.search}${location.hash}`} />
}

function AppFrame() {
  const { cart, catalogError, catalogLoading, locale, refreshCatalog, setLocale } = useApp()
  const { loading: authLoading, user, role, signOutUser } = useAuth()
  const t = useT()
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0)
  const [cartOpen, setCartOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const location = useLocation()
  const navigate = useNavigate()
  const isVendorArea = location.pathname.startsWith('/vendor')

  useEffect(() => {
    setMobileMenuOpen(false)
    setAccountOpen(false)
  }, [location.pathname])

  async function signOut() {
    setSigningOut(true)
    setSignOutError('')
    try {
      await signOutUser()
      setAccountOpen(false)
      navigate('/', { replace: true })
    } catch {
      setSignOutError(t('signOutFailed'))
    } finally {
      setSigningOut(false)
    }
  }

  useEffect(() => {
    if (!mobileMenuOpen) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileMenuOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [mobileMenuOpen])

  useEffect(() => {
    document.documentElement.lang = ({ zh: 'zh-CN' } as Partial<Record<Locale, string>>)[locale] ?? locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  }, [locale])

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="glass-header sticky top-0 z-30 border-b border-line">
        <div className="mx-auto flex min-h-14 max-w-7xl items-center gap-2 px-3 py-1.5 sm:min-h-[76px] sm:gap-3 sm:px-6 sm:py-2.5">
          <Link to="/" aria-label="DukaSure home" className="shrink-0 rounded-lg px-1 py-1 focus-visible:outline-offset-4">
            <img src="/Image%202026-12-02%20at%2009.20.36.jpeg" alt="DukaSure" className="h-9 w-auto max-w-36 object-contain sm:h-11 sm:max-w-44" />
          </Link>
          <nav aria-label="Main navigation" className="desktop-nav-pill mx-auto hidden items-center gap-1 rounded-full border border-line px-2 py-1.5 shadow-card lg:flex">
            <NavItemLink item={navigation[0]} />
            <NavItemLink item={navigation[1]} />
            {user && role === 'buyer' ? <NavItemLink item={navigation[2]} /> : null}
            {user && role === 'vendor' ? <Link to="/vendor" className="flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-medium text-muted hover:bg-soft hover:text-ink"><Store size={17} aria-hidden="true" />Dashboard</Link> : null}
            {user && role === 'operations' ? <Link to="/admin" className="flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-medium text-muted hover:bg-soft hover:text-ink"><ShieldCheck size={17} aria-hidden="true" />Operations</Link> : null}
            <Link to="/explore" className="tactile-btn ml-1 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-on-brand transition hover:opacity-90"><ShieldCheck size={17} aria-hidden="true" />Get Covered</Link>
          </nav>
          <Link to="/explore" className="ml-auto hidden h-10 max-w-md flex-1 items-center gap-2 rounded-control border border-line bg-canvas px-3 text-sm text-muted">
            <Search size={16} aria-hidden="true" />
            {t('searchPlaceholder')}
          </Link>
          <button type="button" onClick={() => setCartOpen(true)} aria-label={`${t('cart')}: ${cartCount}`} className={`relative grid h-11 w-11 place-items-center rounded-full border border-line bg-[var(--glass-control)] text-ink shadow-sm transition hover:-translate-y-0.5 hover:shadow-card ${!user ? 'hidden lg:grid' : ''}`}>
            <ShoppingBag size={19} aria-hidden="true" />
            {cartCount ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-on-brand">{cartCount}</span> : null}
          </button>
          <select
            aria-label="Display currency (checkout is charged in KES)"
            title="Display currency (checkout is charged in KES)"
            value={readDisplayCurrency()}
            onChange={(event) => {
              try { window.localStorage.setItem(DISPLAY_CURRENCY_KEY, event.target.value as DisplayCurrency) } catch { /* keep the current display when storage is unavailable */ }
              window.location.reload()
            }}
            className="h-10 w-[4.4rem] rounded-full border border-line bg-[var(--glass-control)] px-2 text-xs font-semibold text-ink shadow-sm sm:h-11"
          >
            <option value="KES">KES</option>
            <option value="USD">USD</option>
          </select>
          {!authLoading && user ? (
            <div className="relative shrink-0">
              <button type="button" aria-expanded={accountOpen} aria-haspopup="menu" onClick={() => { setAccountOpen((open) => !open); setSignOutError('') }} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-[var(--glass-control)] px-3.5 text-sm font-medium text-ink shadow-sm hover:bg-soft">
                <UserRound size={17} className="shrink-0" aria-hidden="true" />
                <span>{t('account')}</span>
                <ChevronDown size={15} className={`shrink-0 transition-transform ${accountOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {accountOpen ? <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-56 rounded-card border border-line bg-surface p-2 shadow-card">
                <Link role="menuitem" to="/profile" className="flex min-h-11 items-center gap-2 rounded-control px-3 text-sm font-medium hover:bg-soft"><UserRound size={16} aria-hidden="true" />{t('profile')}</Link>
                <button role="menuitem" type="button" disabled={signingOut} onClick={() => void signOut()} className="flex min-h-11 w-full items-center gap-2 rounded-control px-3 text-left text-sm font-medium text-alert-ink hover:bg-alert disabled:opacity-50"><LogOut size={16} aria-hidden="true" />{signingOut ? t('pleaseWait') : t('signOut')}</button>
                {signOutError ? <p role="alert" className="px-3 pb-2 text-xs text-alert-ink">{signOutError}</p> : null}
              </div> : null}
            </div>
          ) : !authLoading ? (
            <Link to="/sign-in" aria-label={t('signIn')} className="hidden h-10 shrink-0 items-center justify-center gap-1.5 rounded-control px-2 text-sm font-medium text-primary hover:bg-trust sm:inline-flex sm:h-11 sm:border sm:border-line sm:px-3">
              <LogIn size={17} aria-hidden="true" />
              <span className="hidden sm:inline">{t('signIn')}</span>
            </Link>
          ) : null}
          <select
            aria-label={t('language')}
            value={locale}
            onChange={(event) => setLocale(event.target.value as Locale)}
            className="hidden h-10 max-w-24 rounded-control border border-line bg-input px-2 text-[11px] font-medium sm:block sm:h-11 sm:text-xs"
          >
            {localeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          {!user && !authLoading ? <button type="button" aria-expanded={mobileMenuOpen} aria-controls="shopper-menu-sheet" onClick={() => setMobileMenuOpen((open) => !open)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line text-ink lg:hidden" aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}>{mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}</button> : null}
        </div>
      </header>

      {!authLoading && !user && mobileMenuOpen ? <div className="shopper-menu-backdrop lg:hidden" onMouseDown={(event) => { if (event.target === event.currentTarget) setMobileMenuOpen(false) }}>
        <nav id="shopper-menu-sheet" aria-label="Shopper menu" className="shopper-menu-sheet glass-panel mx-auto w-full max-w-xl rounded-t-3xl border border-line p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-muted">DUKASURE</p><h2 className="font-display text-lg font-bold">Find your next favorite</h2></div><button type="button" onClick={() => setMobileMenuOpen(false)} className="grid h-11 w-11 place-items-center rounded-full border border-line" aria-label="Close menu"><X size={20} /></button></div>
          <div className="grid gap-2">
            <Link to="/" className="flex min-h-12 items-center rounded-control px-3 font-medium hover:bg-soft">Home</Link>
            <Link to="/explore" className="flex min-h-12 items-center rounded-control px-3 font-medium hover:bg-soft">Explore marketplace</Link>
            <Link to="/explore" className="flex min-h-12 items-center gap-2 rounded-control bg-brand px-3 font-semibold text-on-brand"><ShieldCheck size={18} aria-hidden="true" />Get Covered</Link>
            <Link to="/sign-in" className="flex min-h-12 items-center rounded-control px-3 font-medium hover:bg-soft">Sign in or create account</Link>
          </div>
        </nav>
      </div> : null}

      <div className="mx-auto max-w-7xl sm:px-6">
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
        <main className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 sm:py-8 lg:pb-8">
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
      <OnboardingTour />
      {!location.pathname.startsWith('/checkout') && !location.pathname.startsWith('/sign-in') ? <button
        type="button"
        onClick={() => setCartOpen(true)}
        aria-label={`${t('cart')}: ${cartCount}`}
        className={`fixed right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-brand text-on-brand shadow-[0_8px_24px_rgba(8,11,49,0.24)] ring-1 ring-white/25 transition-transform duration-200 hover:scale-105 lg:hidden ${user ? 'bottom-[calc(env(safe-area-inset-bottom)+5.25rem)]' : 'bottom-[calc(env(safe-area-inset-bottom)+1rem)]'}`}
      >
        <ShoppingBag size={21} aria-hidden="true" />
        {cartCount ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-primary">{cartCount}</span> : null}
      </button> : null}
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
      className={({ isActive }) => `flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-medium transition-all duration-200 ${isActive ? 'bg-trust text-primary shadow-card ring-1 ring-[var(--ds-glass-border)]' : 'text-muted hover:bg-soft hover:text-ink'}`}
    >
      <Icon size={17} aria-hidden="true" />
      {t(item.label as Parameters<typeof t>[0])}
    </NavLink>
  )
}

function RoutedApp() {
  return (
    <Suspense fallback={<p role="status" className="p-6 text-center text-sm text-muted">Loading page…</p>}>
    <Routes>
      <Route element={<AppFrame />}>
        <Route path="/" element={<BuyerHome />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/products/:productId" element={<ProductPage />} />
        <Route path="/vendors/:vendorId" element={<VendorProfilePage />} />
        <Route path="/cart" element={<AuthRequired><CartPage /></AuthRequired>} />
        <Route path="/checkout" element={<AuthRequired><CheckoutPage /></AuthRequired>} />
        <Route path="/orders" element={<AuthRequired><OrdersPage /></AuthRequired>} />
        <Route path="/disputes" element={<AuthRequired><DisputesPage /></AuthRequired>} />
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
    </Suspense>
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
