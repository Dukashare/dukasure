import { useState } from 'react'
import { Link } from 'react-router-dom'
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
  const { vendorProfiles } = useApp()
  const vendor = vendorProfiles[product.vendorId]
  return (
    <Link to={`/products/${product.id}`} className="block overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <ProductImage src={product.image} alt={text(product.name)} />
      <div className="p-3">
        <h3 className="line-clamp-2 min-h-10 text-sm font-medium leading-5">{text(product.name)}</h3>
        <div className="mt-1">
          <Price amount={product.priceKes} />
        </div>
        {vendor ? (
          <div className="mt-2">
            <VendorMarks vendor={vendor} compact />
          </div>
        ) : null}
      </div>
    </Link>
  )
}
