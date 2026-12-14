import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Minus, Plus } from 'lucide-react'
import type { Product } from '@/data/catalog'
import { Skeleton } from '@/components/ui/Feedback'
import { Price } from '@/components/commerce/Price'
import { VendorMarks } from '@/components/trust/TrustMarks'
import { useApp, useLocaleText } from '@/store/AppState'

export function ProductImage({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false)
  if (!src) return <div role="img" aria-label={alt} className="grid aspect-square place-items-center bg-soft text-sm text-muted">No image</div>
  return (
    <div className="relative aspect-square bg-trust">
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
  const { vendorProfiles, vendors, listings, cart, addToCart, setCartQuantity } = useApp()
  const vendor = vendorProfiles[product.vendorId]
  const line = cart.find((item) => item.productId === product.id)
  const quantity = line?.quantity ?? 0
  const available = listings[product.id]?.status === 'approved'
    && vendors[product.vendorId]?.status === 'verified'
    && product.stock > 0
  const [wishlist, setWishlist] = useState(false)
  return (
    <article className="group relative overflow-hidden rounded-card border border-line bg-surface shadow-card transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/30">
      <Link to={`/products/${product.id}`} aria-label={text(product.name)}>
        <ProductImage src={product.image} alt={text(product.name)} />
      </Link>
      <button
        type="button"
        aria-label={wishlist ? 'Remove from saved items' : 'Save item'}
        aria-pressed={wishlist}
        onClick={() => setWishlist((current) => !current)}
        className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full border border-line bg-surface/95 text-primary shadow-card"
      >
        <Heart size={18} fill={wishlist ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
      <div className="p-3">
        <Link to={`/products/${product.id}`}><h3 className="line-clamp-2 min-h-10 text-sm font-medium leading-5">{text(product.name)}</h3></Link>
        <div className="mt-1">
          <Price amount={product.priceKes} />
        </div>
        {vendor ? (
          <div className="mt-2 truncate">
            <VendorMarks vendor={vendor} compact />
          </div>
        ) : null}
        {quantity ? (
          <div className="mt-3 flex h-11 items-center justify-between rounded-control border border-line bg-canvas px-1" aria-label={`Quantity ${quantity}`}>
            <button type="button" aria-label="Decrease quantity" onClick={() => quantity <= 1 ? undefined : setCartQuantity(product.id, quantity - 1)} disabled={quantity <= 1} className="grid h-9 w-9 place-items-center rounded-control text-primary disabled:opacity-40"><Minus size={16} /></button>
            <span key={quantity} className="cart-pop min-w-7 text-center text-sm font-bold tabular-nums">{quantity}</span>
            <button type="button" aria-label="Increase quantity" onClick={() => setCartQuantity(product.id, quantity + 1)} disabled={quantity >= product.stock} className="grid h-9 w-9 place-items-center rounded-control text-primary disabled:opacity-40"><Plus size={16} /></button>
          </div>
        ) : (
          <button type="button" onClick={() => addToCart(product.id)} disabled={!available} className="tactile-btn mt-3 h-11 w-full rounded-control bg-primary px-3 text-sm font-semibold text-white disabled:opacity-40">
            Add to cart
          </button>
        )}
      </div>
    </article>
  )
}
