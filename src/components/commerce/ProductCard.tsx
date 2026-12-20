import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Heart, MapPin, Minus, Plus } from 'lucide-react'
import type { Product } from '@/data/catalog'
import { Skeleton } from '@/components/ui/Feedback'
import { Price } from '@/components/commerce/Price'
import { VendorMarks } from '@/components/trust/TrustMarks'
import { useApp, useLocaleText, useT } from '@/store/AppState'
import { formatKes } from '@/lib/format'

export function ProductImage({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false)
  if (!src) return <div role="img" aria-label={alt} className="grid aspect-square place-items-center bg-soft text-sm text-muted">No image</div>
  return (
    <div className="relative aspect-square overflow-hidden rounded-xl bg-trust ring-1 ring-inset ring-slate-900/5">
      {!loaded ? <Skeleton className="absolute inset-0" /> : null}
      <img
        src={src}
        alt={alt}
        onLoad={() => setLoaded(true)}
        className={loaded ? 'h-full w-full object-cover' : 'h-full w-full object-cover opacity-0'}
      />
    </div>
  )
}

export function ProductCard({ product }: { product: Product }) {
  const text = useLocaleText()
  const t = useT()
  const { vendorProfiles, vendors, listings, cart, addToCart, setCartQuantity, savedProductIds, toggleSavedProduct } = useApp()
  const vendor = vendorProfiles[product.vendorId]
  const line = cart.find((item) => item.productId === product.id)
  const quantity = line?.quantity ?? 0
  const available = listings[product.id]?.status === 'approved'
    && vendors[product.vendorId]?.status === 'verified'
    && (product.gradingEnabled
      ? (product.qualityGrades ?? []).some((grade) => grade.stock > 0)
      : product.stock > 0)
  const wishlist = savedProductIds.includes(product.id)
  const [justAdded, setJustAdded] = useState(false)
  return (
    <article className="glass-panel group relative overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-primary/30">
      <Link to={`/products/${product.id}`} aria-label={text(product.name)}>
        <ProductImage src={product.image} alt={text(product.name)} />
      </Link>
      <button
        type="button"
        aria-label={wishlist ? 'Remove from saved items' : 'Save item'}
        aria-pressed={wishlist}
        onClick={() => toggleSavedProduct(product.id)}
        className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full border border-line bg-[var(--glass-control)] text-primary shadow-sm backdrop-blur-md"
      >
        <Heart size={18} fill={wishlist ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
      <div className="p-4">
        <Link to={`/products/${product.id}`}><h3 className="line-clamp-2 min-h-10 text-sm font-medium leading-5">{text(product.name)}</h3></Link>
        <div className="mt-1">
          {product.gradingEnabled ? (() => {
            const grades = (product.qualityGrades ?? []).filter((grade) => grade.stock > 0)
            if (!grades.length) return <p className="text-sm text-muted">No approved grades available</p>
            const prices = grades.map((grade) => grade.priceKes)
            return <div>
              <p className="text-sm font-semibold tabular-nums">From {formatKes(Math.min(...prices))} to {formatKes(Math.max(...prices))}</p>
              <p className="mt-1 text-xs text-muted">{grades.length} available grade{grades.length === 1 ? '' : 's'}</p>
              <div className="mt-1 flex flex-wrap gap-1">{grades.slice(0, 3).map((grade) => <span key={grade.id} className="rounded-full bg-soft px-2 py-0.5 text-[10px] font-medium">{grade.name}</span>)}</div>
            </div>
          })() : <Price amount={product.priceKes} />}
        </div>
        {vendor ? (
          <Link to={`/vendors/${vendor.id}`} aria-label={`Visit ${vendor.name} shop`} className="mt-3 flex min-h-11 items-center justify-between gap-2 rounded-xl border border-line bg-[var(--glass-control)] px-3 py-2 transition-colors hover:border-primary/40 hover:bg-soft">
            <span className="min-w-0"><span className="block truncate text-xs font-semibold">{vendor.name}</span>{vendor.city ? <span className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-muted"><MapPin size={11} aria-hidden="true" />{vendor.city}</span> : null}</span>
            <span className="flex shrink-0 flex-col items-end gap-1"><VendorMarks vendor={vendor} compact /><ArrowRight size={14} className="text-primary" aria-hidden="true" /></span>
          </Link>
        ) : null}
        {product.gradingEnabled ? (
          <Link to={`/products/${product.id}`} className="mt-3 flex min-h-11 w-full items-center justify-center rounded-control bg-brand px-3 text-sm font-semibold text-on-brand">Choose a grade</Link>
        ) : quantity ? (
          <div className="mt-3 flex h-11 items-center justify-between rounded-control border border-line bg-canvas px-1" aria-label={`Quantity ${quantity}`}>
            <button type="button" aria-label="Decrease quantity" onClick={() => quantity <= 1 ? undefined : setCartQuantity(product.id, quantity - 1)} disabled={quantity <= 1} className="grid h-9 w-9 place-items-center rounded-control text-primary disabled:opacity-40"><Minus size={16} /></button>
            <span key={quantity} className="cart-pop min-w-7 text-center text-sm font-bold tabular-nums">{quantity}</span>
            <button type="button" aria-label="Increase quantity" onClick={() => setCartQuantity(product.id, quantity + 1)} disabled={quantity >= product.stock} className="grid h-9 w-9 place-items-center rounded-control text-primary disabled:opacity-40"><Plus size={16} /></button>
          </div>
        ) : (
          <button type="button" onClick={() => { if (addToCart(product.id) === 'added') { setJustAdded(true); window.setTimeout(() => setJustAdded(false), 1400) } }} disabled={!available} className="tactile-btn mt-3 h-11 w-full rounded-control bg-brand px-3 text-sm font-semibold text-on-brand disabled:opacity-40">
            {justAdded ? <><Check size={16} className="mr-1" aria-hidden="true" />{t('added')}</> : t('addToCart')}
          </button>
        )}
      </div>
    </article>
  )
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return <div role="status" aria-label="Loading products" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
    {Array.from({ length: count }, (_, index) => <div key={index} className="glass-skeleton-card">
      <Skeleton className="aspect-square" />
      <div className="space-y-3 p-4"><Skeleton className="h-4 w-4/5 rounded" /><Skeleton className="h-4 w-2/5 rounded" /><Skeleton className="h-3 w-3/5 rounded" /><Skeleton className="mt-2 h-11 w-full rounded-control" /></div>
    </div>)}
    <span className="sr-only">Loading listings…</span>
  </div>
}
