import { useEffect, type ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  BadgeDollarSign,
  ClipboardCheck,
  LayoutDashboard,
  LogIn,
  ListChecks,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
  Wallet,
} from 'lucide-react'
import { AppStateProvider, useApp, useT } from '@/store/AppState'
import { FirebaseAuthProvider, useAuth } from '@/store/AuthState'
import { vendors as catalogVendors } from '@/data/catalog'
import { BuyerHome, CartPage, CheckoutPage, ExplorePage, OrderDetailPage, OrdersPage, PaymentPage, PaymentsPage, ProductPage, ProfilePage, SignInPage, VendorProfilePage } from '@/app/BuyerPages'
import { VendorAccountPage, VendorEarningsPage, VendorOrdersPage, VendorOverviewPage, VendorProductsPage } from '@/app/VendorPages'
import { AdminDisputesPage, AdminListingsPage, AdminOverviewPage, AdminTransactionsPage, AdminVerificationPage, AdminUsersPage } from '@/app/OperationsPages'
import { DemoNotice } from '@/app/shared'

type AppRole = 'buyer' | 'vendor' | 'operations'
type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }

const navByRole: Record<AppRole, NavItem[]> = {
  buyer: [
    { to: '/', label: 'home', icon: Store, end: true },
    { to: '/explore', label: 'explore', icon: Search },
    { to: '/orders', label: 'orders', icon: Package },
    { to: '/payments', label: 'payments', icon: Wallet },
    { to: '/profile', label: 'profile', icon: UserRound },
  ],
  vendor: [
    { to: '/vendor', label: 'overview', icon: LayoutDashboard, end: true },
    { to: '/vendor/orders', label: 'orders', icon: Package },
    { to: '/vendor/products', label: 'products', icon: ShoppingBag },
    { to: '/vendor/earnings', label: 'earnings', icon: Wallet },
    { to: '/vendor/account', label: 'account', icon: UserRound },
  ],
  operations: [
    { to: '/operations', label: 'overview', icon: LayoutDashboard, end: true },
    { to: '/operations/verification', label: 'verification', icon: ClipboardCheck },
    { to: '/operations/listings', label: 'listings', icon: ListChecks },
    { to: '/operations/transactions', label: 'transactions', icon: BadgeDollarSign },
    { to: '/operations/disputes', label: 'disputes', icon: ShieldCheck },
    { to: '/operations/users', label: 'users', icon: UserRound },
  ],
}

function RoleGate({ role, children }: { role: AppRole; children: ReactNode }) {
  const { role: currentRole } = useApp()
  const location = useLocation()
  const home = currentRole === 'buyer' ? '/' : `/${currentRole}`
  return currentRole === role || location.pathname === '/sign-in' ? children : <Navigate to={home} replace />
}

function AuthRequired({ children }: { children: ReactNode }) {
  const { loading, user } = useAuth()
  const t = useT()
  const location = useLocation()
  if (loading) return <p role="status" className="p-6 text-center text-sm text-muted">{t('checkingSignIn')}</p>
  return user ? children : <SignInPage returnTo={location.pathname} />
}

function AppFrame({ role }: { role: AppRole }) {
  const { activeVendorId, cart, locale, role: currentRole, setActiveVendorId, setLocale, setRole } = useApp()
  const { loading: authLoading, user } = useAuth()
  const t = useT()
  const navigate = useNavigate()
  const nav = navByRole[role]
  const base = role === 'buyer' ? '/' : `/${role}`
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  function changeRole(nextRole: AppRole) {
    setRole(nextRole)
    navigate(nextRole === 'buyer' ? '/' : `/${nextRole}`)
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <Link to={base} className="shrink-0 font-display text-base font-extrabold tracking-tight text-primary sm:text-xl">
            DUKASURE
          </Link>
          <span className="hidden rounded-full bg-soft px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted sm:inline-flex">
            Demo
          </span>
          {role === 'buyer' ? (
            <Link to="/explore" className="ml-auto hidden h-10 max-w-md flex-1 items-center gap-2 rounded-control border border-line bg-canvas px-3 text-sm text-muted sm:flex">
              <Search size={16} aria-hidden="true" />
              {t('searchPlaceholder')}
            </Link>
          ) : <div className="ml-auto" />}
          {role === 'buyer' ? (
            <Link to="/cart" aria-label={`${t('cart')}: ${cartCount}`} className="relative grid h-11 w-11 place-items-center rounded-control border border-line text-ink hover:bg-soft">
              <ShoppingBag size={19} aria-hidden="true" />
              {cartCount ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">{cartCount}</span> : null}
            </Link>
          ) : null}
          {!authLoading && !user ? (
            <Link to="/sign-in" aria-label={t('signIn')} className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-control px-2 text-sm font-medium text-primary hover:bg-trust sm:h-11 sm:border sm:border-line sm:px-3">
              <LogIn size={17} aria-hidden="true" />
              <span className="hidden sm:inline">{t('signIn')}</span>
            </Link>
          ) : null}
          <select
            aria-label={t('shoppingAs')}
            value={currentRole}
            onChange={(event) => changeRole(event.target.value as AppRole)}
            className="h-10 w-20 rounded-control border border-line bg-surface px-1 text-[11px] font-medium sm:h-11 sm:w-auto sm:max-w-none sm:px-3 sm:text-sm"
          >
            <option value="buyer">{t('buyer')}</option>
            <option value="vendor">{t('vendor')}</option>
            <option value="operations">Ops</option>
          </select>
          {role === 'vendor' ? (
            <select aria-label="Vendor preview account" value={activeVendorId} onChange={(event) => setActiveVendorId(event.target.value)} className="hidden h-11 max-w-36 rounded-control border border-line bg-surface px-2 text-xs sm:block">
              {catalogVendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}
            </select>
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
        <div className="px-4 pt-3 sm:px-0">
          <DemoNotice>
            {t('notLive')} {t('demoRoleNotice')}
          </DemoNotice>
        </div>
        {role === 'operations' ? (
          <div className="grid gap-6 px-4 py-5 sm:grid-cols-[14rem_minmax(0,1fr)] sm:px-0">
            <aside className="hidden sm:block">
              <nav aria-label={t('operations')} className="sticky top-24 space-y-1">
                {nav.map((item) => <NavItemLink key={item.to} item={item} t={t} />)}
                <NavItemLink item={{ to: '/operations/audit', label: 'audit', icon: ArrowUpRight }} t={t} />
              </nav>
            </aside>
            <main className="min-w-0 pb-24 sm:pb-8">
              <nav aria-label={t('operations')} className="scroll-row mb-4 flex gap-2 overflow-x-auto sm:hidden">
                {nav.map((item) => <NavItemLink key={item.to} item={item} t={t} />)}
                <NavItemLink item={{ to: '/operations/audit', label: 'audit', icon: ArrowUpRight }} t={t} />
              </nav>
              <Outlet />
            </main>
          </div>
        ) : (
          <>
            <nav aria-label={role === 'buyer' ? t('buyer') : t('vendor')} className="hidden items-center gap-2 px-4 py-3 sm:flex">
              {nav.map((item) => <NavItemLink key={item.to} item={item} t={t} />)}
              {role === 'buyer' ? <Link to="/cart" className="ml-auto inline-flex items-center gap-2 rounded-control px-3 py-2 text-sm font-medium text-primary hover:bg-trust">{t('cart')}<ArrowUpRight size={15} aria-hidden="true" /></Link> : null}
            </nav>
            <main className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 sm:py-8 sm:pb-8">
              <Outlet />
            </main>
          </>
        )}
      </div>

      <nav aria-label="Primary mobile navigation" className="fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-surface sm:hidden" style={{ gridTemplateColumns: `repeat(${role === 'operations' ? 4 : nav.length}, minmax(0, 1fr))` }}>
        {(role === 'operations' ? [nav[0], nav[1], nav[4], { to: '/operations/users', label: 'users', icon: UserRound }] : nav).map((item) => {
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

function NavItemLink({ item, t }: { item: NavItem; t: ReturnType<typeof useT> }) {
  const Icon = item.icon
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

function BuyerLayout() {
  return <AppFrame role="buyer" />
}

function VendorLayout() {
  return <AppFrame role="vendor" />
}

function OperationsLayout() {
  return <AppFrame role="operations" />
}

function RoutedApp() {
  return (
    <Routes>
      <Route path="/" element={<RoleGate role="buyer"><BuyerLayout /></RoleGate>}>
        <Route index element={<BuyerHome />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="products/:productId" element={<ProductPage />} />
        <Route path="vendors/:vendorId" element={<VendorProfilePage />} />
        <Route path="cart" element={<AuthRequired><CartPage /></AuthRequired>} />
        <Route path="checkout" element={<AuthRequired><CheckoutPage /></AuthRequired>} />
        <Route path="payment/:orderId" element={<AuthRequired><PaymentPage /></AuthRequired>} />
        <Route path="orders" element={<AuthRequired><OrdersPage /></AuthRequired>} />
        <Route path="orders/:orderId" element={<AuthRequired><OrderDetailPage /></AuthRequired>} />
        <Route path="payments" element={<AuthRequired><PaymentsPage /></AuthRequired>} />
        <Route path="profile" element={<AuthRequired><ProfilePage /></AuthRequired>} />
        <Route path="sign-in" element={<><BuyerHome /><SignInPage returnTo="/" /></>} />
      </Route>
      <Route path="/vendor" element={<RoleGate role="vendor"><AuthRequired><VendorLayout /></AuthRequired></RoleGate>}>
        <Route index element={<VendorOverviewPage />} />
        <Route path="orders" element={<VendorOrdersPage />} />
        <Route path="products" element={<VendorProductsPage />} />
        <Route path="earnings" element={<VendorEarningsPage />} />
        <Route path="account" element={<VendorAccountPage />} />
      </Route>
      <Route path="/operations" element={<RoleGate role="operations"><AuthRequired><OperationsLayout /></AuthRequired></RoleGate>}>
        <Route index element={<AdminOverviewPage />} />
        <Route path="verification" element={<AdminVerificationPage />} />
        <Route path="listings" element={<AdminListingsPage />} />
        <Route path="transactions" element={<AdminTransactionsPage />} />
        <Route path="disputes" element={<AdminDisputesPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="audit" element={<AdminTransactionsPage auditOnly />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <FirebaseAuthProvider>
          <RoutedApp />
        </FirebaseAuthProvider>
      </BrowserRouter>
    </AppStateProvider>
  )
}
