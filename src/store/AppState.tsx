import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { applyEvent, createOrder, type Address, type OrderEvent, type OrderRecord, type TransitionResult } from '@/domain/orderState'
import { deliveryKes, getVendor, products as catalogProducts, vendors, type CategoryId, type Product, type Review } from '@/data/catalog'
import { buildSeedOrders } from '@/data/seed'
import { translate, type Locale, type MessageKey } from '@/locales'

export type Role = 'buyer' | 'vendor' | 'operations'

export type CartLine = { productId: string; quantity: number }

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

type Snapshot = {
  locale: Locale
  role: Role
  cart: CartLine[]
  orders: OrderRecord[]
  address: Address
  vendors: Record<string, VendorState>
  activeVendorId: string
  products: Product[]
  listings: Record<string, ListingState>
  reviews: Record<string, Review[]>
  adminAudit: AdminAuditEntry[]
}

type Store = Snapshot & {
  setLocale: (locale: Locale) => void
  setRole: (role: Role) => void
  setActiveVendorId: (id: string) => void
  updateAddress: (address: Address) => void
  addToCart: (productId: string) => 'added' | 'vendor_unverified' | 'listing_unavailable' | 'different_vendor' | 'out_of_stock'
  setCartQuantity: (productId: string, quantity: number) => void
  removeFromCart: (productId: string) => void
  placeOrder: (lines: CartLine[], mpesaPhone: string) => OrderRecord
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

const STORAGE_KEY = 'dukasure-mvp-v2'

const defaultAddress: Address = {
  name: 'Jane Achieng',
  phone: '0712345678',
  area: 'Kilimani',
  line: 'Argwings Kodhek Road',
  city: 'Nairobi',
}

function initialVendors(): Record<string, VendorState> {
  return Object.fromEntries(vendors.map((vendor) => [vendor.id, { status: vendor.status, note: '' }]))
}

function initialSnapshot(): Snapshot {
  const fallback: Snapshot = {
    locale: 'en',
    role: 'buyer',
    cart: [],
    orders: buildSeedOrders(),
    address: defaultAddress,
    vendors: initialVendors(),
    activeVendorId: 'juma',
    products: catalogProducts,
    reviews: {},
    adminAudit: [],
    listings: Object.fromEntries(
      catalogProducts.map((product) => [
        product.id,
        { status: product.id === 'tray' ? 'pending' : 'approved', note: '' },
      ]),
    ),
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Snapshot
    if (!parsed.orders || !parsed.address) return fallback
    return {
      ...fallback,
      ...parsed,
      vendors: { ...fallback.vendors, ...parsed.vendors },
      products: parsed.products ?? fallback.products,
      listings: { ...fallback.listings, ...parsed.listings },
      reviews: parsed.reviews ?? fallback.reviews,
    }
  } catch {
    return fallback
  }
}

const AppContext = createContext<Store | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot>(initialSnapshot)

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
  }, [snapshot])

  const store = useMemo<Store>(() => {
    return {
      ...snapshot,
      setLocale: (locale) => setSnapshot((prev) => ({ ...prev, locale })),
      setRole: (role) => setSnapshot((prev) => ({ ...prev, role })),
      setActiveVendorId: (activeVendorId) => {
        if (!vendors.some((vendor) => vendor.id === activeVendorId)) throw new Error(`Unknown vendor: ${activeVendorId}`)
        setSnapshot((prev) => ({ ...prev, activeVendorId }))
      },
      updateAddress: (address) => setSnapshot((prev) => ({ ...prev, address })),
      addToCart: (productId) => {
        const product = snapshot.products.find((item) => item.id === productId)
        if (!product || product.stock < 1) return 'out_of_stock'
        if (snapshot.listings[productId]?.status !== 'approved') return 'listing_unavailable'
        const vendor = getVendor(product.vendorId)
        if (!vendor || snapshot.vendors[product.vendorId]?.status !== 'verified') return 'vendor_unverified'
        const otherVendor = snapshot.cart.some((line) => {
          const item = snapshot.products.find((candidate) => candidate.id === line.productId)
          return item && item.vendorId !== product.vendorId
        })
        if (otherVendor) return 'different_vendor'
        const existing = snapshot.cart.find((line) => line.productId === productId)
        if (existing && existing.quantity >= product.stock) return 'out_of_stock'
        setSnapshot((prev) => {
          const current = prev.cart.find((line) => line.productId === productId)
          const cart = current
            ? prev.cart.map((line) => (line.productId === productId ? { ...line, quantity: line.quantity + 1 } : line))
            : [...prev.cart, { productId, quantity: 1 }]
          return { ...prev, cart }
        })
        return 'added'
      },
      setCartQuantity: (productId, quantity) =>
        setSnapshot((prev) => {
          const product = prev.products.find((item) => item.id === productId)
          if (!product) throw new Error(`Unknown product: ${productId}`)
          if (!Number.isInteger(quantity) || quantity < 1 || quantity > product.stock) {
            throw new RangeError(`Quantity must be between 1 and ${product.stock}`)
          }
          return {
            ...prev,
            cart: prev.cart.map((line) => (line.productId === productId ? { ...line, quantity } : line)),
          }
        }),
      removeFromCart: (productId) =>
        setSnapshot((prev) => ({ ...prev, cart: prev.cart.filter((line) => line.productId !== productId) })),
      placeOrder: (lines, mpesaPhone) => {
        if (lines.length === 0) throw new Error('Cannot place an empty order')
        const productsInOrder = lines.map((line) => {
          const product = snapshot.products.find((item) => item.id === line.productId)
          if (!product) throw new Error(`Unknown product: ${line.productId}`)
          if (snapshot.listings[line.productId]?.status !== 'approved') {
            throw new Error('Checkout is unavailable until the listing is approved')
          }
          if (snapshot.vendors[product.vendorId]?.status !== 'verified') {
            throw new Error('Checkout is unavailable until the vendor is verified')
          }
          if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > product.stock) {
            throw new RangeError(`Invalid quantity for ${line.productId}`)
          }
          return product
        })
        if (new Set(productsInOrder.map((product) => product.vendorId)).size > 1) {
          throw new Error('Place a separate order for each vendor')
        }
        const goods = lines.reduce((sum, line) => {
          const product = snapshot.products.find((item) => item.id === line.productId)
          return sum + (product?.priceKes ?? 0) * line.quantity
        }, 0)
        const order = createOrder({
          id: `DS-${Date.now().toString().slice(-7)}`,
          lines: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            unitKes: snapshot.products.find((item) => item.id === line.productId)?.priceKes ?? 0,
          })),
          amountKes: goods + deliveryKes,
          deliveryKes,
          mpesaPhone: mpesaPhone.replace(/\s/g, ''),
          address: snapshot.address,
          createdAt: new Date().toISOString(),
        })
        setSnapshot((prev) => ({
          ...prev,
          orders: [order, ...prev.orders],
          cart: prev.cart.filter((line) => !lines.some((item) => item.productId === line.productId)),
        }))
        return order
      },
      apply: (id, event) => {
        const order = snapshot.orders.find((item) => item.id === id)
        if (!order) return null
        const result = applyEvent(order, event, new Date().toISOString())
        if (!result.ok) return result
        setSnapshot((prev) => ({
          ...prev,
          orders: prev.orders.map((item) => item.id === id ? result.order : item),
        }))
        return result
      },
      removeOrder: (id) => setSnapshot((prev) => ({ ...prev, orders: prev.orders.filter((order) => order.id !== id) })),
      submitReview: (orderId, productId, rating, text) => {
        const order = snapshot.orders.find((item) => item.id === orderId)
        if (order?.status !== 'released' || !order.lines.some((line) => line.productId === productId)) return 'not_eligible'
        if (snapshot.reviews[productId]?.some((review) => review.id === `purchase-${orderId}-${productId}`)) return 'already_reviewed'
        const cleanText = text.trim()
        if (!Number.isInteger(rating) || rating < 1 || rating > 5 || cleanText.length < 5) return 'invalid'
        const product = snapshot.products.find((item) => item.id === productId)
        if (!product) return 'not_eligible'
        const review: Review = {
          id: `purchase-${orderId}-${productId}`,
          author: snapshot.address.name,
          rating,
          date: new Date().toISOString(),
          text: {
            en: snapshot.locale === 'en' ? cleanText : '',
            sw: snapshot.locale === 'sw' ? cleanText : '',
          },
          verifiedPurchase: true,
          language: snapshot.locale,
        }
        setSnapshot((prev) => ({
          ...prev,
          reviews: { ...prev.reviews, [productId]: [...(prev.reviews[productId] ?? []), review] },
        }))
        return 'submitted'
      },
      setVendorReview: (id, status, note) =>
        setSnapshot((prev) => ({
          ...prev,
          vendors: { ...prev.vendors, [id]: { status, note } },
          adminAudit: [
            {
              id: `vendor-${Date.now()}`,
              at: new Date().toISOString(),
              targetType: 'vendor',
              targetId: id,
              action: status === 'verified' ? 'verified' : status,
              reason: note,
            },
            ...prev.adminAudit,
          ],
        })),
      setListingStatus: (id, status, note = '') =>
        setSnapshot((prev) => ({
          ...prev,
          listings: { ...prev.listings, [id]: { status, note } },
          adminAudit: [
            {
              id: `listing-${Date.now()}`,
              at: new Date().toISOString(),
              targetType: 'listing',
              targetId: id,
              action: status,
              reason: note,
            },
            ...prev.adminAudit,
          ],
        })),
      setProductStock: (id, stock) =>
        setSnapshot((prev) => {
          if (!Number.isInteger(stock) || stock < 0) throw new RangeError('Stock must be a non-negative integer')
          if (!prev.products.some((product) => product.id === id)) throw new Error(`Unknown product: ${id}`)
          return {
            ...prev,
            products: prev.products.map((product) => product.id === id ? { ...product, stock } : product),
          }
        }),
      addProduct: (input) => {
        const id = `listing-${Date.now().toString(36)}`
        const product: Product = {
          ...input,
          id,
          rating: 0,
          reviewCount: 0,
          popular: false,
          reviews: [],
        }
        setSnapshot((prev) => ({
          ...prev,
          products: [...prev.products, product],
          listings: { ...prev.listings, [id]: { status: 'pending', note: '' } },
        }))
        return product
      },
    }
  }, [snapshot])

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
  return (copy: { en: string; sw: string }) => copy[locale]
}
