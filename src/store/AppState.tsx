import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Address, OrderEvent, OrderRecord, OrderStatus, TransitionResult } from '@/domain/orderState'
import type { CategoryId, Product, ProductQualityGrade, Review, Vendor } from '@/data/catalog'
import { apiRequest } from '@/lib/api'
import { toUserFacingError, type UserFacingError } from '@/lib/errors'
import { translate, type Locale, type MessageKey } from '@/locales'
import { useAuth } from '@/store/AuthState'

export type Role = 'buyer' | 'vendor' | 'operations'
export type CartLine = { productId: string; gradeId?: string; quantity: number }
type VendorState = { status: 'verified' | 'pending' | 'rejected' | 'unverified'; note: string }
export type ListingStatus = 'pending' | 'approved' | 'rejected' | 'archived'
type ListingState = { status: ListingStatus; note: string }
export type AdminAuditEntry = {
  id: string
  at: string
  targetType: 'vendor' | 'listing'
  targetId: string
  action: string
  reason: string
}

type CatalogProduct = {
  id: string
  vendorId: string
  category: string
  name: { en: string; sw: string }
  description: { en: string; sw: string }
  priceKes: number
  stock: number
  imageUrl: string | null
  vendorName: string
  vendorCity: string
  vendorBio: { en: string; sw: string }
  vendorStatus: VendorState['status']
  vendorCreatedAt: string
  gradingEnabled?: boolean
  qualityGrades?: ProductQualityGrade[]
}

type ApiOrder = {
  id: string
  amountKes: number
  deliveryKes: number
  address: Address
  orderStatus: string
  paymentStatus: string
  escrowStatus: string
  createdAt: string
  lines: OrderRecord['lines']
}

type ApiPayment = {
  id: string
  status: string
  providerReference: string | null
  failureReason: string | null
}

type Snapshot = {
  locale: Locale
  cart: CartLine[]
  savedProductIds: string[]
  orders: OrderRecord[]
  address: Address
  vendors: Record<string, VendorState>
  vendorProfiles: Record<string, Vendor>
  activeVendorId: string
  products: Product[]
  listings: Record<string, ListingState>
  reviews: Record<string, Review[]>
  adminAudit: AdminAuditEntry[]
  deliveryKes: number
}

type Store = Snapshot & {
  role: Role
  catalogLoading: boolean
  catalogError: UserFacingError | null
  ordersLoading: boolean
  ordersError: UserFacingError | null
  refreshCatalog: () => Promise<void>
  refreshOrders: () => Promise<OrderRecord[]>
  setLocale: (locale: Locale) => void
  toggleSavedProduct: (productId: string) => void
  setRole: (role: Role) => void
  setActiveVendorId: (id: string) => void
  updateAddress: (address: Address) => void
  addToCart: (productId: string, gradeId?: string, quantity?: number) => 'added' | 'vendor_unverified' | 'listing_unavailable' | 'different_vendor' | 'out_of_stock' | 'invalid_grade'
  setCartQuantity: (productId: string, quantity: number, gradeId?: string) => void
  removeFromCart: (productId: string, gradeId?: string) => void
  placeOrder: (lines: CartLine[], address: Address, idempotencyKey: string) => Promise<{ orderId: string }>
  initiatePayment: (orderId: string, phone: string, idempotencyKey: string) => Promise<{
    paymentId: string
    status: string
    reused?: boolean
    outcome?: 'unknown'
  }>
  getPaymentStatus: (paymentId: string) => Promise<ApiPayment>
  getCurrentPayment: (orderId: string) => Promise<ApiPayment | null>
  cancelOrder: (id: string) => Promise<void>
  apply: (id: string, event: OrderEvent) => TransitionResult | null
  removeOrder: (id: string) => void
  submitReview: (orderId: string, productId: string, rating: number, text: string) => 'submitted' | 'not_eligible' | 'already_reviewed' | 'invalid'
  setVendorReview: (id: string, status: VendorState['status'], note: string) => void
  setListingStatus: (id: string, status: ListingStatus, note?: string) => void
  setProductStock: (id: string, stock: number) => void
  addProduct: (input: {
    vendorId: string
    category: CategoryId
    priceKes: number
    stock: number
    image: string
    name: { en: string; sw: string }
    description: { en: string; sw: string }
  }) => Product
}

const defaultAddress: Address = { name: '', phone: '', area: '', line: '', city: '' }
const categories: CategoryId[] = ['fashion', 'electronics', 'home', 'beauty', 'kids', 'grocery']
const CART_STORAGE_KEY = 'dukasure-cart-v1'
const SAVED_STORAGE_KEY = 'dukasure-saved-v1'
const LOCALE_STORAGE_KEY = 'dukasure-locale-v1'

function loadSavedLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
    return saved && ['en', 'sw', 'es', 'fr', 'it', 'pt', 'de', 'ar', 'hi', 'zh', 'ja'].includes(saved) ? saved as Locale : 'en'
  } catch {
    return 'en'
  }
}

function loadSavedCart(): CartLine[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter((line): line is CartLine => Boolean(line)
      && typeof line.productId === 'string'
      && (line.gradeId === undefined || typeof line.gradeId === 'string')
      && Number.isInteger(line.quantity) && line.quantity > 0)
  } catch {
    return []
  }
}

function loadSavedProducts(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

function mapCategory(category: string): CategoryId {
  const result = categories.find((value) => value === category)
  if (!result) throw new Error(`Unknown product category from API: ${category}`)
  return result
}

function mapOrder(order: ApiOrder): OrderRecord {
  let status: OrderStatus = 'pending_payment'
  if (order.orderStatus === 'cancelled') status = 'cancelled'
  else if (order.orderStatus === 'disputed') status = 'disputed'
  else if (order.paymentStatus === 'refunded' || order.escrowStatus === 'refunded') status = 'refunded'
  else if (order.escrowStatus === 'released') status = 'released'
  else if (order.escrowStatus === 'held') {
    switch (order.orderStatus) {
      case 'preparing':
      case 'out_for_delivery':
      case 'delivered':
        status = order.orderStatus
        break
      default:
        status = 'funds_held'
    }
  } else if (order.paymentStatus === 'confirmed') status = 'payment_confirmed'
  return {
    id: order.id,
    lines: order.lines,
    amountKes: order.amountKes,
    deliveryKes: order.deliveryKes,
    mpesaPhone: '',
    address: order.address,
    status,
    publishedReleaseAt: null,
    releaseCount: order.escrowStatus === 'released' ? 1 : 0,
    appliedCallbackIds: [],
    deliveryOtp: null,
    otpEvidence: null,
    disputeOpen: order.orderStatus === 'disputed',
    disputeReason: null,
    audit: [],
    createdAt: order.createdAt,
  }
}

function unavailable(feature: string): never {
  throw new Error(`${feature} is unavailable until its backend workflow is implemented.`)
}

const AppContext = createContext<Store | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth()
  const [snapshot, setSnapshot] = useState<Snapshot>(() => ({
    locale: loadSavedLocale(),
    cart: loadSavedCart(),
    savedProductIds: loadSavedProducts(),
    orders: [],
    address: defaultAddress,
    vendors: {},
    vendorProfiles: {},
    activeVendorId: '',
    products: [],
    listings: {},
    reviews: {},
    adminAudit: [],
    deliveryKes: 0,
  }))
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogError, setCatalogError] = useState<UserFacingError | null>(null)
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [ordersError, setOrdersError] = useState<UserFacingError | null>(null)

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true)
    try {
      const response = await apiRequest<{ products: CatalogProduct[]; deliveryKes: number }>('/products')
      const vendorProfiles = Object.fromEntries(response.products.map((product) => {
        const createdAt = new Date(product.vendorCreatedAt)
        const vendor: Vendor = {
          id: product.vendorId,
          name: product.vendorName,
          owner: '',
          city: product.vendorCity,
          status: product.vendorStatus === 'verified' ? 'verified' : 'pending',
          trustScore: null,
          sales: 0,
          since: String(createdAt.getFullYear()),
          bio: product.vendorBio,
        }
        return [vendor.id, vendor]
      }))
      const products: Product[] = response.products.map((product) => ({
        id: product.id,
        vendorId: product.vendorId,
        category: mapCategory(product.category),
        priceKes: product.gradingEnabled && product.qualityGrades?.length
          ? Math.min(...product.qualityGrades.map((grade) => grade.priceKes))
          : product.priceKes,
        stock: product.gradingEnabled
          ? (product.qualityGrades ?? []).reduce((total, grade) => total + grade.stock, 0)
          : product.stock,
        rating: 0,
        reviewCount: 0,
        image: product.imageUrl ?? '',
        popular: false,
        name: product.name,
        description: product.description,
        reviews: [],
        gradingEnabled: product.gradingEnabled ?? false,
        qualityGrades: product.qualityGrades ?? [],
      }))
      setSnapshot((previous) => ({
        ...previous,
        products,
        vendorProfiles,
        vendors: Object.fromEntries(Object.values(vendorProfiles).map((vendor) => [
          vendor.id,
          { status: vendor.status, note: '' },
        ])),
        listings: Object.fromEntries(products.map((product) => [product.id, { status: 'approved', note: '' }])),
        deliveryKes: response.deliveryKes,
      }))
      setCatalogError(null)
    } catch (error) {
      setCatalogError(toUserFacingError(error, 'marketplaceLoadFailed'))
    } finally {
      setCatalogLoading(false)
    }
  }, [])

  const refreshOrders = useCallback(async () => {
    if (!user) {
      setSnapshot((previous) => ({ ...previous, orders: [] }))
      setOrdersError(null)
      return []
    }

    setOrdersLoading(true)
    try {
      const response = await apiRequest<{ orders: ApiOrder[] }>('/orders', {}, user)
      const orders = response.orders.map(mapOrder)
      setSnapshot((previous) => ({ ...previous, orders }))
      setOrdersError(null)
      return orders
    } catch (error) {
      setOrdersError(toUserFacingError(error, 'ordersLoadFailed'))
      return []
    } finally {
      setOrdersLoading(false)
    }
  }, [user])

  useEffect(() => {
    void refreshCatalog()
  }, [refreshCatalog])

  useEffect(() => {
    try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(snapshot.cart)) } catch { /* Cart still works for this session if storage is unavailable. */ }
  }, [snapshot.cart])

  useEffect(() => {
    try { localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(snapshot.savedProductIds)) } catch { /* Saved items stay available for this session. */ }
  }, [snapshot.savedProductIds])

  useEffect(() => {
    if (authLoading) return
    void refreshOrders()
  }, [authLoading, refreshOrders])

  const store = useMemo<Store>(() => ({
    ...snapshot,
    role: 'buyer',
    catalogLoading,
    catalogError,
    ordersLoading,
    ordersError,
    refreshCatalog,
    refreshOrders,
    setLocale: (locale) => {
      try { localStorage.setItem(LOCALE_STORAGE_KEY, locale) } catch { /* Keep the in-memory preference when storage is unavailable. */ }
      setSnapshot((previous) => ({ ...previous, locale }))
    },
    toggleSavedProduct: (productId) => setSnapshot((previous) => ({
      ...previous,
      savedProductIds: previous.savedProductIds.includes(productId)
        ? previous.savedProductIds.filter((id) => id !== productId)
        : [...previous.savedProductIds, productId],
    })),
    setRole: () => unavailable('Role switching'),
    setActiveVendorId: () => unavailable('Vendor tools'),
    updateAddress: (address) => setSnapshot((previous) => ({ ...previous, address })),
    addToCart: (productId, gradeId, requestedQuantity) => {
      const product = snapshot.products.find((item) => item.id === productId)
      const grade = gradeId ? product?.qualityGrades?.find((item) => item.id === gradeId) : undefined
      if (!product) return 'out_of_stock'
      if (product.gradingEnabled && (!grade || grade.stock < 1)) return 'invalid_grade'
      if (!product.gradingEnabled && gradeId) return 'invalid_grade'
      const availableStock = grade?.stock ?? product.stock
      const minimum = grade?.minimumOrderQuantity ?? 1
      const quantityToAdd = requestedQuantity ?? minimum
      if (availableStock < 1 || quantityToAdd < minimum || (grade && quantityToAdd > 100)) return 'out_of_stock'
      if (snapshot.listings[productId]?.status !== 'approved') return 'listing_unavailable'
      if (snapshot.vendors[product.vendorId]?.status !== 'verified') return 'vendor_unverified'
      const otherVendor = snapshot.cart.some((line) => {
        const item = snapshot.products.find((candidate) => candidate.id === line.productId)
        return item && item.vendorId !== product.vendorId
      })
      if (otherVendor) return 'different_vendor'
      const existing = snapshot.cart.find((line) => line.productId === productId && line.gradeId === gradeId)
      if ((existing?.quantity ?? 0) + quantityToAdd > availableStock) return 'out_of_stock'
      setSnapshot((previous) => {
        const current = previous.cart.find((line) => line.productId === productId && line.gradeId === gradeId)
        const cart = current
          ? previous.cart.map((line) => line.productId === productId && line.gradeId === gradeId ? { ...line, quantity: line.quantity + quantityToAdd } : line)
          : [...previous.cart, { productId, ...(gradeId ? { gradeId } : {}), quantity: quantityToAdd }]
        return { ...previous, cart }
      })
      return 'added'
    },
    setCartQuantity: (productId, quantity, gradeId) => setSnapshot((previous) => {
      const product = previous.products.find((item) => item.id === productId)
      if (!product) throw new Error(`Unknown product: ${productId}`)
      const grade = gradeId ? product.qualityGrades?.find((item) => item.id === gradeId) : undefined
      const stock = grade ? Math.min(grade.stock, 100) : product.stock
      const moq = grade?.minimumOrderQuantity ?? 1
      if (!Number.isInteger(quantity) || quantity < moq || quantity > stock) {
        throw new RangeError(`Quantity must be between ${moq} and ${stock}`)
      }
      return {
        ...previous,
        cart: previous.cart.map((line) => line.productId === productId && line.gradeId === gradeId ? { ...line, quantity } : line),
      }
    }),
    removeFromCart: (productId, gradeId) => setSnapshot((previous) => ({
      ...previous,
      cart: previous.cart.filter((line) => line.productId !== productId || line.gradeId !== gradeId),
    })),
    placeOrder: async (lines, address, idempotencyKey) => {
      if (!user) throw new Error('Sign in before placing an order.')
      const result = await apiRequest<{ orderId: string }>('/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ items: lines, address }),
      }, user)
      setSnapshot((previous) => ({
        ...previous,
        cart: previous.cart.filter((line) => !lines.some((item) => item.productId === line.productId && item.gradeId === line.gradeId)),
      }))
      await refreshOrders()
      return result
    },
    initiatePayment: async (orderId, phone, idempotencyKey) => {
      if (!user) throw new Error('Sign in before requesting M-Pesa payment.')
      const digits = phone.replace(/\s/g, '')
      const normalized = digits.startsWith('0') ? `254${digits.slice(1)}` : digits.startsWith('+254') ? digits.slice(1) : digits
      return apiRequest<{ paymentId: string; status: string; reused?: boolean }>('/payments/stk-push', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({ orderId, phone: normalized }),
      }, user)
    },
    getPaymentStatus: async (paymentId) => {
      if (!user) throw new Error('Sign in before checking payment.')
      const result = await apiRequest<{ payment: ApiPayment }>(
        `/payments/${encodeURIComponent(paymentId)}`,
        {},
        user,
      )
      return result.payment
    },
    getCurrentPayment: async (orderId) => {
      if (!user) throw new Error('Sign in before checking payment.')
      const result = await apiRequest<{ payment: ApiPayment | null }>(
        `/payments/orders/${encodeURIComponent(orderId)}/current`,
        {},
        user,
      )
      return result.payment
    },
    cancelOrder: async (id) => {
      if (!user) throw new Error('Sign in before cancelling an order.')
      await apiRequest(`/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST' }, user)
      await refreshOrders()
    },
    apply: () => unavailable('Order state changes'),
    removeOrder: () => unavailable('Order deletion'),
    submitReview: () => unavailable('Reviews'),
    setVendorReview: () => unavailable('Vendor verification'),
    setListingStatus: () => unavailable('Listing moderation'),
    setProductStock: () => unavailable('Inventory management'),
    addProduct: () => unavailable('Product creation'),
  }), [
    snapshot,
    catalogLoading,
    catalogError,
    ordersLoading,
    ordersError,
    refreshCatalog,
    refreshOrders,
    user,
  ])

  return <AppContext.Provider value={store}>{children}</AppContext.Provider>
}

export function useApp() {
  const store = useContext(AppContext)
  if (!store) throw new Error('useApp must be used within AppStateProvider')
  return store
}

export function useT() {
  const { locale } = useApp()
  return (key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars)
}

export function useLocaleText() {
  const { locale } = useApp()
  return (copy: { en: string; sw: string }) => locale === 'sw' ? copy.sw : copy.en
}
