import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { applyEvent, createOrder, type Address, type OrderEvent, type OrderRecord, type TransitionResult } from '@/domain/orderState'
import { deliveryKes, vendors } from '@/data/catalog'
import { buildSeedOrders } from '@/data/seed'
import { translate, type Locale, type MessageKey } from '@/locales'

export type Role = 'buyer' | 'vendor' | 'operations'

export type CartLine = { productId: string; quantity: number }

type VendorState = { status: 'verified' | 'pending'; note: string }

type Snapshot = {
  locale: Locale
  role: Role
  cart: CartLine[]
  orders: OrderRecord[]
  address: Address
  signedIn: boolean
  vendors: Record<string, VendorState>
}

type Store = Snapshot & {
  setLocale: (locale: Locale) => void
  setRole: (role: Role) => void
  setSignedIn: (signedIn: boolean) => void
  updateAddress: (address: Address) => void
  addToCart: (productId: string) => void
  removeFromCart: (productId: string) => void
  placeOrder: (lines: CartLine[], mpesaPhone: string) => OrderRecord
  apply: (id: string, event: OrderEvent) => TransitionResult
  removeOrder: (id: string) => void
  setVendorReview: (id: string, status: 'verified' | 'pending', note: string) => void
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
    signedIn: true,
    vendors: initialVendors(),
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Snapshot
    if (!parsed.orders || !parsed.address) return fallback
    return { ...fallback, ...parsed, vendors: { ...fallback.vendors, ...parsed.vendors } }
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
      setSignedIn: (signedIn) => setSnapshot((prev) => ({ ...prev, signedIn })),
      updateAddress: (address) => setSnapshot((prev) => ({ ...prev, address })),
      addToCart: (productId) =>
        setSnapshot((prev) => {
          const existing = prev.cart.find((line) => line.productId === productId)
          const cart = existing
            ? prev.cart.map((line) => (line.productId === productId ? { ...line, quantity: line.quantity + 1 } : line))
            : [...prev.cart, { productId, quantity: 1 }]
          return { ...prev, cart }
        }),
      removeFromCart: (productId) =>
        setSnapshot((prev) => ({ ...prev, cart: prev.cart.filter((line) => line.productId !== productId) })),
      placeOrder: (lines, mpesaPhone) => {
        const goods = lines.reduce((sum, line) => {
          const product = line.productId
          const price = snapshotPrice(product)
          return sum + price * line.quantity
        }, 0)
        const order = createOrder({
          id: `DS-${Math.floor(20000 + Math.random() * 70000)}`,
          lines: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            unitKes: snapshotPrice(line.productId),
          })),
          amountKes: goods + deliveryKes,
          deliveryKes,
          mpesaPhone: mpesaPhone.replace(/\s/g, ''),
          address: snapshot.address,
          createdAt: new Date().toISOString(),
        })
        setSnapshot((prev) => ({ ...prev, orders: [order, ...prev.orders], cart: [] }))
        return order
      },
      apply: (id, event) => {
        let result: TransitionResult | null = null
        setSnapshot((prev) => ({
          ...prev,
          orders: prev.orders.map((order) => {
            if (order.id !== id) return order
            result = applyEvent(order, event, new Date().toISOString())
            return result.order
          }),
        }))
        if (!result) {
          const missing = snapshot.orders.find((order) => order.id === id)
          return { ok: false, error: 'invalid_transition', order: missing ?? snapshot.orders[0] }
        }
        return result
      },
      removeOrder: (id) => setSnapshot((prev) => ({ ...prev, orders: prev.orders.filter((order) => order.id !== id) })),
      setVendorReview: (id, status, note) =>
        setSnapshot((prev) => ({
          ...prev,
          vendors: { ...prev.vendors, [id]: { status, note } },
        })),
    }
  }, [snapshot])

  return <AppContext.Provider value={store}>{children}</AppContext.Provider>
}

function snapshotPrice(productId: string) {
  const prices: Record<string, number> = {
    sneakers: 2500,
    headphones: 3800,
    shirt: 1800,
    lamp: 4200,
    mug: 900,
    'arc-lamp': 6400,
    speaker: 3100,
    tray: 1500,
  }
  return prices[productId] ?? 0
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
