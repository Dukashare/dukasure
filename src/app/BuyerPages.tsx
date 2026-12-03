import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, MapPin, Minus, Plus, Search, ShieldCheck, Star, Trash2, X } from 'lucide-react'
import { ProductCard, ProductImage } from '@/components/commerce/ProductCard'
import { OrderProgress } from '@/components/orders/OrderProgress'
import { ProtectionCard } from '@/components/payments/ProtectionCard'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { OtpInput, TextField } from '@/components/ui/Field'
import { Banner, EmptyState } from '@/components/ui/Feedback'
import { PendingMark, TrustScore, VerifiedMark } from '@/components/trust/TrustMarks'
import { areas, getVendor, type CategoryId, type Product } from '@/data/catalog'
import { formatKes, formatPhone, isKePhone } from '@/lib/format'
import { useApp, useLocaleText, useT } from '@/store/AppState'
import { useAuth } from '@/store/AuthState'
import type { MessageKey } from '@/locales'
import { PageTitle, Panel, StatePill, TrustNote, useDateFormatter } from '@/app/shared'

const categories: CategoryId[] = ['fashion', 'electronics', 'home', 'beauty', 'kids', 'grocery']

function isProductAvailable(product: Product, listings: Record<string, { status: string }>, vendorStatus: Record<string, { status: string }>) {
  const vendor = getVendor(product.vendorId)
  return listings[product.id]?.status === 'approved' && (vendorStatus[product.vendorId]?.status ?? vendor?.status) === 'verified'
}

function ProductGrid({ items }: { items: Product[] }) {
  const t = useT()
  if (!items.length) return <EmptyState title={t('emptySearch')} body={t('emptySearchBody')} />
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{items.map((product) => <ProductCard key={product.id} product={product} />)}</div>
}

function CategoryName({ category }: { category: CategoryId }) {
  const t = useT()
  const key = category === 'home' ? 'homeCat' : category
  return <>{t(key)}</>
}

export function BuyerHome() {
  const { products, listings, vendors } = useApp()
  const t = useT()
  const text = useLocaleText()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const visible = products.filter((product) => isProductAvailable(product, listings, vendors))
  const popular = visible.filter((product) => product.popular).slice(0, 4)
  const featuredVendors = Object.keys(vendors)
    .map((id) => ({ vendor: getVendor(id), status: vendors[id] }))
    .filter((entry) => entry.vendor && entry.status.status === 'verified')
    .slice(0, 3)

  function search(event: FormEvent) {
    event.preventDefault()
    navigate(`/explore?q=${encodeURIComponent(query)}`)
  }

  return (
    <div className="space-y-9">
      <section className="grid grid-cols-1 gap-6 rounded-card bg-primary p-5 text-white sm:grid-cols-[1.2fr_0.8fr] sm:p-8">
        <div className="self-center">
          <p className="text-sm font-medium text-white/80">{t('tagline')}</p>
          <h1 className="mt-2 max-w-xl font-display text-3xl font-bold leading-tight sm:text-4xl">{t('marketingHeading')}</h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-white/80">{t('marketingBody')}</p>
          <form onSubmit={search} className="mt-5 flex max-w-xl gap-2 rounded-control bg-white p-1.5">
            <label htmlFor="home-search" className="sr-only">{t('searchPlaceholder')}</label>
            <Search size={19} className="ml-2 mt-3 shrink-0 text-muted" aria-hidden="true" />
            <input id="home-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('searchPlaceholder')} className="h-10 min-w-0 flex-1 text-sm text-ink outline-none" />
            <Button type="submit" className="h-10 px-4">{t('explore')}</Button>
          </form>
        </div>
        <div className="rounded-card bg-white/10 p-4 sm:p-5">
          <div className="flex items-center gap-2"><ShieldCheck size={20} aria-hidden="true" /><p className="font-semibold">{t('protectedShopTitle')}</p></div>
          <ol className="mt-4 space-y-3 text-sm text-white/90">
            <li className="flex gap-3"><span className="font-display font-bold text-accent">01</span> {t('protectedStepPay')}</li>
            <li className="flex gap-3"><span className="font-display font-bold text-accent">02</span> {t('protectedStepHold')}</li>
            <li className="flex gap-3"><span className="font-display font-bold text-accent">03</span> {t('protectedStepConfirm')}</li>
          </ol>
          <Link to="/explore" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4">Explore the marketplace <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      </section>

      <section aria-label={t('products')}>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{t('today')}</p><h2 className="mt-1 font-display text-xl font-bold">{t('popular')}</h2></div>
          <Link to="/explore" className="text-sm font-medium text-primary underline">{t('seeAll')}</Link>
        </div>
        <ProductGrid items={popular} />
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{t('verified')}</p><h2 className="mt-1 font-display text-xl font-bold">{t('localSellers')}</h2></div>
          <Link to="/explore" className="text-sm font-medium text-primary underline">{t('seeAll')}</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {featuredVendors.map(({ vendor }) => vendor ? (
            <Link key={vendor.id} to={`/vendors/${vendor.id}`} className="rounded-card border border-line bg-surface p-4 shadow-card hover:border-primary/40">
              <div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{vendor.name}</h3><p className="mt-1 text-sm text-muted">{vendor.city}</p></div><VerifiedMark compact /></div>
              <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">{text(vendor.bio)}</p>
              {vendor.trustScore != null ? <div className="mt-3"><TrustScore score={vendor.trustScore} /></div> : null}
            </Link>
          ) : null)}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {categories.slice(0, 3).map((category) => (
          <Link key={category} to={`/explore?category=${category}`} className="flex min-h-24 items-center justify-between rounded-card border border-line bg-surface p-4 hover:bg-soft">
            <span className="font-semibold"><CategoryName category={category} /></span><ArrowRight size={18} className="text-primary" aria-hidden="true" />
          </Link>
        ))}
      </section>
      <p className="text-center text-xs text-muted">{t('illustrative')}</p>
    </div>
  )
}

export function ExplorePage() {
  const { products, listings, vendors } = useApp()
  const t = useT()
  const text = useLocaleText()
  const params = new URLSearchParams(window.location.search)
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [category, setCategory] = useState(params.get('category') ?? '')
  const [verifiedOnly, setVerifiedOnly] = useState(true)
  const [sort, setSort] = useState('relevance')
  const [maxPrice, setMaxPrice] = useState('')
  const filtered = products.filter((product) => {
    const vendor = getVendor(product.vendorId)
    if (!isProductAvailable(product, listings, vendors)) return false
    const needle = query.trim().toLocaleLowerCase()
    const matchesText = !needle || `${text(product.name)} ${text(product.description)} ${vendor?.name ?? ''}`.toLocaleLowerCase().includes(needle)
    return matchesText
      && (!category || product.category === category)
      && (!verifiedOnly || vendors[product.vendorId]?.status === 'verified')
      && (!maxPrice || product.priceKes <= Number(maxPrice))
  })
  const sorted = useMemo(() => [...filtered].sort((a, b) => {
    if (sort === 'price-low') return a.priceKes - b.priceKes
    if (sort === 'price-high') return b.priceKes - a.priceKes
    if (sort === 'newest') return products.indexOf(b) - products.indexOf(a)
    return Number(b.popular) - Number(a.popular)
  }), [filtered, products, sort])

  return (
    <div>
      <PageTitle title={t('explore')} description="Search verified local sellers and compare products before you buy." />
      <Panel className="mb-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextField id="explore-search" label={t('searchPrompt')} placeholder={t('searchPlaceholder')} value={query} onChange={(event) => setQuery(event.target.value)} />
          <label className="block"><span className="mb-2 block text-sm font-medium">{t('category')}</span><select value={category} onChange={(event) => setCategory(event.target.value)} className="h-[52px] w-full rounded-control border border-line bg-surface px-4"><option value="">{t('allCategories')}</option>{categories.map((item) => <option key={item} value={item}>{text({ en: item === 'home' ? 'Home' : item[0].toUpperCase() + item.slice(1), sw: item === 'home' ? 'Nyumba' : item })}</option>)}</select></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">{t('maxPrice')}</span><input type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder={t('anyPrice')} className="h-[52px] w-full rounded-control border border-line bg-surface px-4" /></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">{t('sortBy')}</span><select value={sort} onChange={(event) => setSort(event.target.value)} className="h-[52px] w-full rounded-control border border-line bg-surface px-4"><option value="relevance">{t('relevance')}</option><option value="newest">{t('newest')}</option><option value="price-low">{t('priceLowToHigh')}</option><option value="price-high">{t('priceHighToLow')}</option></select></label>
        </div>
        <label className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={verifiedOnly} onChange={(event) => setVerifiedOnly(event.target.checked)} className="h-4 w-4 accent-primary" />{t('verifiedOnly')}</label>
      </Panel>
      <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">{t('results')} <span className="font-normal text-muted">({sorted.length})</span></h2></div>
      <ProductGrid items={sorted} />
    </div>
  )
}

export function ProductPage() {
  const { productId } = useParams()
  const { addToCart, products, vendors, listings, reviews } = useApp()
  const t = useT()
  const text = useLocaleText()
  const date = useDateFormatter()
  const navigate = useNavigate()
  const [notice, setNotice] = useState('')
  const product = products.find((item) => item.id === productId)
  if (!product) return <EmptyState title={t('emptySearch')} body={t('emptySearchBody')} action={<Link to="/explore" className="text-primary underline">{t('browse')}</Link>} />
  const currentProduct = product
  const vendor = getVendor(currentProduct.vendorId)
  if (!vendor) return <EmptyState title={t('sellerUnavailable')} body={t('productUnavailable')} />
  const productReviews = [...currentProduct.reviews, ...(reviews[currentProduct.id] ?? [])]
  const reviewCount = currentProduct.reviewCount + (reviews[currentProduct.id]?.length ?? 0)
  const reviewRating = reviewCount
    ? (currentProduct.rating * currentProduct.reviewCount + (reviews[currentProduct.id] ?? []).reduce((sum, review) => sum + review.rating, 0)) / reviewCount
    : null
  const verified = vendors[vendor.id]?.status === 'verified'
  const available = listings[currentProduct.id]?.status === 'approved' && verified && currentProduct.stock > 0

  function add(buyNow: boolean) {
    const result = addToCart(currentProduct.id)
    if (result === 'added') {
      setNotice(t('added'))
      if (buyNow) navigate('/cart')
    } else if (result === 'different_vendor') {
      setNotice(t('differentSellerCart'))
    } else if (result === 'vendor_unverified') {
      setNotice(t('checkoutClosed'))
    } else if (result === 'listing_unavailable') {
      setNotice(t('listingUnavailable'))
    } else {
      setNotice(t('outOfStock'))
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/explore" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-primary"><ArrowLeft size={16} aria-hidden="true" />{t('back')}</Link>
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-8">
        <ProductImage src={currentProduct.image} alt={text(currentProduct.name)} />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {verified ? <VerifiedMark /> : <PendingMark />}
            {verified && vendor.trustScore != null ? <TrustScore score={vendor.trustScore} /> : null}
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold sm:text-3xl">{text(currentProduct.name)}</h1>
          <div className="mt-3"><PriceBlock amount={currentProduct.priceKes} /></div>
          <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Star size={16} className="fill-accent text-accent" aria-hidden="true" />{reviewRating ? `${reviewRating.toFixed(1)} (${reviewCount} ${t('reviews').toLocaleLowerCase()})` : t('noReviews')}</p>
          <p className="mt-4 leading-7 text-muted">{text(currentProduct.description)}</p>
          <p className={`mt-4 text-sm font-medium ${currentProduct.stock < 5 ? 'text-amber-800' : 'text-primary'}`}>{t(currentProduct.stock < 5 ? 'lowStock' : 'inStock', { count: currentProduct.stock })}</p>
          <Link to={`/vendors/${vendor.id}`} className="mt-4 block rounded-card border border-line bg-surface p-4 hover:bg-soft">
            <span className="text-xs text-muted">{t('vendor')}</span>
            <span className="mt-1 flex items-center justify-between gap-2 font-semibold">{vendor.name}<ArrowRight size={16} aria-hidden="true" /></span>
            <span className="mt-1 block text-sm text-muted">{vendor.city} · {t('sales', { count: vendor.sales })}</span>
          </Link>
          <TrustNote>{t('protectionBody')}</TrustNote>
          {!available ? <Banner tone="alert" title={!verified ? t('checkoutClosed') : currentProduct.stock < 1 ? t('outOfStock') : t('listingUnavailable')}>{!verified ? vendors[vendor.id]?.note || 'Seller verification is pending.' : null}</Banner> : null}
          {notice ? <p role="status" className="mt-3 text-sm text-primary">{notice}</p> : null}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Button disabled={!available} onClick={() => add(false)}>{t('addToCart')}</Button>
            <Button variant="secondary" disabled={!available} onClick={() => add(true)}>{t('buyNow')}</Button>
          </div>
          <p className="mt-3 text-xs leading-5 text-muted">Demo listing: inventory, payment and seller details are sample data stored on this device.</p>
        </div>
      </div>
      <section className="mt-9">
        <h2 className="mb-3 font-display text-xl font-bold">{t('reviews')}</h2>
        {productReviews.length ? <div className="grid gap-3 sm:grid-cols-2">{productReviews.map((review) => <Panel key={review.id}><div className="flex justify-between gap-2"><strong>{review.author}</strong><span className="inline-flex items-center gap-1 text-sm"><Star size={14} className="fill-accent text-accent" aria-hidden="true" />{review.rating}</span></div><p className="mt-2 text-sm leading-6 text-muted">{review.verifiedPurchase && review.language ? review.text[review.language] : text(review.text)}</p><p className="mt-2 text-xs text-muted">{review.verifiedPurchase ? `${date(review.date)} · ${t('verifiedPurchase')}` : `${review.date} · ${t('sampleReview')}`}</p></Panel>)}</div> : <p className="text-sm text-muted">{t('noReviews')}</p>}
      </section>
    </div>
  )
}

function PriceBlock({ amount }: { amount: number }) {
  return <p className="font-display text-3xl font-bold tabular-nums">{formatKes(amount)}</p>
}

export function VendorProfilePage() {
  const { vendorId } = useParams()
  const { products, vendors: states } = useApp()
  const text = useLocaleText()
  const t = useT()
  const vendor = vendorId ? getVendor(vendorId) : undefined
  if (!vendor) return <EmptyState title="Seller not found" body="This seller profile is not available." />
  const verified = states[vendor.id]?.status === 'verified'
  const listings = products.filter((product) => product.vendorId === vendor.id && product.id)
  return (
    <div>
      <PageTitle title={vendor.name} description={text(vendor.bio)} />
      <div className="grid gap-4 md:grid-cols-[1fr_19rem]">
        <Panel>
          <div className="flex flex-wrap items-center gap-3">{verified ? <VerifiedMark /> : <PendingMark />}{verified && vendor.trustScore != null ? <TrustScore score={vendor.trustScore} /> : null}</div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Metric label={t('sales', { count: vendor.sales })} value={vendor.sales.toLocaleString()} />
            <Metric label={t('memberSince', { year: vendor.since })} value={vendor.since} />
            <Metric label={t('area')} value={vendor.city} />
          </div>
          {!verified ? <Banner tone="alert" title={t('pendingReview')}>{states[vendor.id]?.note || 'Identity and business details are still being reviewed.'}</Banner> : null}
          <p className="mt-5 text-xs text-muted">Seller profile figures are illustrative sample data.</p>
        </Panel>
        <ProtectionCard compact />
      </div>
      <section className="mt-8">
        <h2 className="mb-4 font-display text-xl font-bold">{t('sellerListings')}</h2>
        <ProductGrid items={listings} />
      </section>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-control bg-canvas p-3"><p className="text-xs text-muted">{label}</p><p className="mt-1 font-semibold tabular-nums">{value}</p></div>
}

export function CartPage() {
  const { cart, products, removeFromCart, setCartQuantity, vendors } = useApp()
  const t = useT()
  const text = useLocaleText()
  const lines = cart.map((line) => ({ ...line, product: products.find((product) => product.id === line.productId) })).filter((line) => line.product)
  const vendor = lines[0]?.product ? getVendor(lines[0].product.vendorId) : undefined
  const subtotal = lines.reduce((sum, line) => sum + (line.product?.priceKes ?? 0) * line.quantity, 0)
  if (!lines.length) return <EmptyState title={t('cartEmpty')} body={t('cartEmptyBody')} action={<Link to="/explore" className="inline-flex min-h-11 items-center text-primary underline">{t('browse')}</Link>} />
  return (
    <div>
      <PageTitle title={t('cart')} description={vendor ? `Order from ${vendor.name}` : undefined} />
      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-3">
          {lines.map(({ product, quantity }) => product ? (
            <Panel key={product.id} className="flex gap-3 p-3 sm:gap-4 sm:p-4">
              <Link to={`/products/${product.id}`} className="w-24 shrink-0 overflow-hidden rounded-control sm:w-28"><ProductImage src={product.image} alt={text(product.name)} /></Link>
              <div className="min-w-0 flex-1">
                <Link to={`/products/${product.id}`} className="font-semibold hover:underline">{text(product.name)}</Link>
                <p className="mt-1 text-xs text-muted">{vendor?.name}</p>
                <p className="mt-2 font-display font-semibold tabular-nums">{formatKes(product.priceKes)}</p>
                <div className="mt-3 flex items-center gap-2">
                  <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setCartQuantity(product.id, quantity - 1)} className="grid h-10 w-10 place-items-center rounded-control border border-line disabled:opacity-40"><Minus size={16} /></button>
                  <span className="min-w-8 text-center tabular-nums">{quantity}</span>
                  <button type="button" aria-label="Increase quantity" disabled={quantity >= product.stock} onClick={() => setCartQuantity(product.id, quantity + 1)} className="grid h-10 w-10 place-items-center rounded-control border border-line disabled:opacity-40"><Plus size={16} /></button>
                  <button type="button" onClick={() => removeFromCart(product.id)} className="ml-auto inline-flex min-h-10 items-center gap-1 px-2 text-sm text-alert-ink"><Trash2 size={15} />{t('removed')}</button>
                </div>
              </div>
            </Panel>
          ) : null)}
        </div>
        <Panel className="h-fit">
          <h2 className="font-display text-lg font-bold">{t('orderSummary')}</h2>
          <div className="mt-4 flex justify-between text-sm"><span>{t('subtotal')}</span><span className="tabular-nums">{formatKes(subtotal)}</span></div>
          <div className="mt-3 flex justify-between text-sm"><span>{t('delivery')}</span><span className="tabular-nums">{formatKes(150)}</span></div>
          <div className="mt-4 flex justify-between border-t border-line pt-4 font-semibold"><span>{t('total')}</span><span className="tabular-nums">{formatKes(subtotal + 150)}</span></div>
          <TrustNote>{t('protectionBody')}</TrustNote>
          {vendor && vendors[vendor.id]?.status !== 'verified' ? <p className="mt-3 text-sm text-alert-ink">{t('checkoutClosed')}</p> : <Link to="/checkout" className="mt-4 block"><Button className="w-full">{t('checkout')}</Button></Link>}
        </Panel>
      </div>
    </div>
  )
}

export function CheckoutPage() {
  const { address: savedAddress, cart, placeOrder, updateAddress, products } = useApp()
  const t = useT()
  const navigate = useNavigate()
  const [address, setAddress] = useState(savedAddress)
  const [phone, setPhone] = useState(savedAddress.phone)
  const [error, setError] = useState('')
  const lines = cart.filter((line) => products.some((product) => product.id === line.productId))
  const subtotal = lines.reduce((sum, line) => sum + (products.find((product) => product.id === line.productId)?.priceKes ?? 0) * line.quantity, 0)

  function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (!address.name.trim()) return setError(t('nameInvalid'))
    if (!address.line.trim()) return setError(t('streetInvalid'))
    if (!isKePhone(phone)) return setError(t('phoneInvalid'))
    if (!lines.length) return setError(t('cartEmpty'))
    try {
      updateAddress({ ...address, phone })
      const order = placeOrder(lines, phone)
      navigate(`/payment/${order.id}`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Order could not be created.')
    }
  }

  if (!lines.length) return <EmptyState title={t('cartEmpty')} body={t('cartEmptyBody')} action={<Link to="/explore" className="text-primary underline">{t('browse')}</Link>} />

  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title={t('checkout')} description="Review delivery details before requesting an M-Pesa payment prompt." />
      <div className="grid gap-5 md:grid-cols-[1fr_19rem]">
        <form onSubmit={submit} className="space-y-4">
          <Panel>
            <h2 className="font-display text-lg font-bold">{t('deliveryAddress')}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <TextField id="recipient" label={t('fullName')} value={address.name} onChange={(event) => setAddress({ ...address, name: event.target.value })} required />
              <TextField id="delivery-phone" label={t('phone')} type="tel" inputMode="tel" value={address.phone} onChange={(event) => setAddress({ ...address, phone: event.target.value })} required />
              <label className="block"><span className="mb-2 block text-sm font-medium">{t('area')}</span><select aria-label={t('area')} value={address.area} onChange={(event) => setAddress({ ...address, area: event.target.value })} className="h-[52px] w-full rounded-control border border-line bg-surface px-4">{areas.map((area) => <option key={area}>{area}</option>)}</select></label>
              <TextField id="street-address" label={t('street')} value={address.line} onChange={(event) => setAddress({ ...address, line: event.target.value })} required />
              <TextField id="city" label={t('city')} value={address.city} onChange={(event) => setAddress({ ...address, city: event.target.value })} required />
              <TextField id="mpesa-phone" label={t('mpesaNumber')} type="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required />
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-control border border-dashed border-line bg-canvas p-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-trust text-primary"><MapPin size={18} /></span>
              <div><p className="text-sm font-medium">{t('mapLabel', { area: address.area })}</p><p className="text-xs text-muted">Map pin selection is a demo placeholder; no Google Maps key is configured.</p></div>
            </div>
          </Panel>
          {error ? <Banner tone="alert">{error}</Banner> : null}
          <Button type="submit" className="w-full">{t('continue')} · {formatKes(subtotal + 150)}</Button>
        </form>
        <div className="space-y-4">
          <Panel>
            <h2 className="font-display text-lg font-bold">{t('orderSummary')}</h2>
            {lines.map((line) => {
              const product = products.find((item) => item.id === line.productId)
              return product ? <div key={line.productId} className="mt-3 flex justify-between gap-3 text-sm"><span>{line.quantity} × {product.name.en}</span><span className="shrink-0 tabular-nums">{formatKes(product.priceKes * line.quantity)}</span></div> : null
            })}
            <div className="mt-4 flex justify-between border-t border-line pt-3 text-sm"><span>{t('delivery')}</span><span>{formatKes(150)}</span></div>
            <div className="mt-3 flex justify-between font-semibold"><span>{t('total')}</span><span className="tabular-nums">{formatKes(subtotal + 150)}</span></div>
          </Panel>
          <ProtectionCard compact />
          <p className="text-xs leading-5 text-muted">{t('checkoutDemo')}</p>
        </div>
      </div>
    </div>
  )
}

export function PaymentPage() {
  const { orderId } = useParams()
  const { orders, apply } = useApp()
  const t = useT()
  const date = useDateFormatter()
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const order = orders.find((item) => item.id === orderId)
  if (!order) return <EmptyState title="Payment not found" body="This order may have been cleared from this browser session." action={<Link to="/orders" className="text-primary underline">{t('orders')}</Link>} />
  const currentOrder = order
  const result = !['pending_payment', 'cancelled'].includes(currentOrder.status) ? currentOrder : null

  function completePayment(success: boolean) {
    const applied = apply(currentOrder.id, { type: 'payment_callback', success, callbackId: `demo-${currentOrder.id}` })
    if (!applied) return setMessage('Order could not be found.')
    if (applied.ok) {
      setMessage(t('paymentReceived'))
      if (success) navigate(`/orders/${currentOrder.id}`)
    } else {
      setMessage(success ? applied.error : t('paymentNotConfirmed'))
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={result ? (result.status === 'released' ? t('released') : result.status === 'refunded' ? t('refunded') : result.status === 'disputed' ? t('disputed') : t('paid')) : currentOrder.status === 'cancelled' ? t('cancelledOrders') : t('completePayment')} description={t('order', { id: currentOrder.id })} />
      {currentOrder.status === 'cancelled' ? (
        <div className="space-y-4"><Banner tone="alert">{t('cancelledUnpaid')}</Banner><Link to="/cart"><Button variant="secondary" className="w-full">{t('cart')}</Button></Link></div>
      ) : result ? (
        <div className="space-y-4">
          <Banner title={t('paymentProtection')}>{result.status === 'refunded' ? t('refundedBody') : result.status === 'released' ? t('releasedDetail') : result.status === 'disputed' ? t('disputeOpen') : `${t('fundsHeld')} · ${formatKes(currentOrder.amountKes)}. ${t('heldBody')}`}</Banner>
          <Panel><dl className="grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-muted">{t('transactionRecord')}</dt><dd className="mt-1 font-medium">{currentOrder.id}</dd></div><div><dt className="text-muted">{t('mpesa')}</dt><dd className="mt-1 font-medium">{formatPhone(currentOrder.mpesaPhone)}</dd></div><div><dt className="text-muted">{t('status')}</dt><dd className="mt-1"><OrderStatus status={currentOrder.status} /></dd></div><div><dt className="text-muted">{t('today')}</dt><dd className="mt-1">{date(currentOrder.createdAt)}</dd></div></dl></Panel>
          <Link to={`/orders/${currentOrder.id}`}><Button className="w-full">{t('trackOrder')}</Button></Link>
        </div>
      ) : (
        <div className="space-y-4">
          <Panel>
            <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-full bg-trust text-primary"><ShieldCheck size={20} /></span><div><h2 className="font-semibold">{t('mpesa')}</h2><p className="text-sm text-muted">{t('sentTo')} {formatPhone(order.mpesaPhone)}</p></div></div>
              <p className="mt-4 text-sm leading-6">{t('promptBody')}</p>
              <div className="mt-5 flex items-center justify-between border-t border-line pt-4"><span className="text-sm text-muted">{t('total')}</span><strong className="font-display text-xl tabular-nums">{formatKes(currentOrder.amountKes)}</strong></div>
          </Panel>
          <Banner tone="alert">{t('cancelLeavesUnpaid')} {t('demoNoSafaricom')}</Banner>
          {message ? <p role="status" className="text-sm text-alert-ink">{message}</p> : null}
          <Button className="w-full" onClick={() => completePayment(true)}>{t('successfulCallback')}</Button>
          <button type="button" onClick={() => completePayment(false)} className="min-h-11 w-full text-sm text-muted underline">{t('failedCallback')}</button>
          <button type="button" onClick={() => { const cancelled = apply(currentOrder.id, { type: 'cancel' }); if (cancelled?.ok) navigate('/orders'); else setMessage(t('policyUnavailable')) }} className="min-h-11 w-full text-sm text-primary underline">{t('cancelPaymentRequest')}</button>
        </div>
      )}
    </div>
  )
}

export function OrdersPage() {
  const { orders, products } = useApp()
  const t = useT()
  const date = useDateFormatter()
  const [filter, setFilter] = useState('all')
  const filtered = orders.filter((order) => {
    if (filter === 'active') return !['released', 'refunded', 'cancelled'].includes(order.status)
    if (filter === 'completed') return order.status === 'released'
    if (filter === 'cancelled') return order.status === 'cancelled'
    if (filter === 'disputed') return order.status === 'disputed'
    return true
  })
  return (
    <div>
      <PageTitle title={t('yourOrders')} description="Track delivery and see exactly where your payment stands." />
      <div className="scroll-row mb-4 flex gap-2 overflow-x-auto">{['all', 'active', 'completed', 'cancelled', 'disputed'].map((value) => <Chip key={value} selected={filter === value} onClick={() => setFilter(value)}>{value === 'all' ? t('filterAll') : value === 'active' ? t('activeOrders') : value === 'completed' ? t('completedOrders') : value === 'cancelled' ? t('cancelledOrders') : t('disputed')}</Chip>)}</div>
      {filtered.length ? <div className="space-y-3">{filtered.map((order) => {
        const product = products.find((item) => item.id === order.lines[0]?.productId)
        const vendor = product ? getVendor(product.vendorId) : undefined
        return (
          <Link key={order.id} to={`/orders/${order.id}`} className="flex items-center gap-3 rounded-card border border-line bg-surface p-3 shadow-card hover:border-primary/40 sm:gap-4 sm:p-4">
            {product ? <div className="w-16 shrink-0 overflow-hidden rounded-control"><ProductImage src={product.image} alt="" /></div> : null}
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{order.id}</span><OrderStatus status={order.status} /></div><p className="mt-1 truncate text-sm text-muted">{vendor?.name ?? 'Dukasure seller'} · {date(order.createdAt)}</p><p className="mt-1 font-display font-semibold tabular-nums">{formatKes(order.amountKes)}</p></div>
            <ArrowRight size={18} className="shrink-0 text-primary" aria-hidden="true" />
          </Link>
        )
      })}</div> : <EmptyState title={t('ordersEmpty')} body={t('ordersEmptyBody')} action={<Link to="/explore" className="text-primary underline">{t('browse')}</Link>} />}
    </div>
  )
}

function OrderStatus({ status }: { status: string }) {
  const t = useT()
  const tones: Record<string, 'success' | 'warning' | 'error' | 'neutral' | 'info'> = {
    funds_held: 'success', payment_confirmed: 'success', preparing: 'info', out_for_delivery: 'info',
    delivered: 'warning', released: 'success', disputed: 'error', refunded: 'neutral', pending_payment: 'warning', cancelled: 'neutral',
  }
  const labels: Record<string, Parameters<typeof t>[0]> = {
    funds_held: 'heldFunds',
    payment_confirmed: 'paid',
    preparing: 'preparing',
    out_for_delivery: 'outForDelivery',
    delivered: 'delivered',
    released: 'released',
    disputed: 'disputed',
    refunded: 'refunded',
    pending_payment: 'pendingPayment',
    cancelled: 'cancelledOrders',
  }
  return <StatePill tone={tones[status] ?? 'neutral'}>{t(labels[status] ?? 'status')}</StatePill>
}

export function OrderDetailPage() {
  const { orderId } = useParams()
  const { orders, products, apply, reviews, submitReview } = useApp()
  const t = useT()
  const date = useDateFormatter()
  const text = useLocaleText()
  const [otp, setOtp] = useState('')
  const [reason, setReason] = useState('not_delivered')
  const [details, setDetails] = useState('')
  const [ratings, setRatings] = useState<Record<string, number>>({})
  const [reviewTexts, setReviewTexts] = useState<Record<string, string>>({})
  const [reviewMessages, setReviewMessages] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const order = orders.find((item) => item.id === orderId)
  if (!order) return <EmptyState title="Order not found" body="This order may have been cleared from this browser session." action={<Link to="/orders" className="text-primary underline">{t('orders')}</Link>} />
  const currentOrder = order
  const firstProduct = products.find((item) => item.id === currentOrder.lines[0]?.productId)
  const vendor = firstProduct ? getVendor(firstProduct.vendorId) : undefined
  const canDispute = ['funds_held', 'preparing', 'out_for_delivery', 'delivered'].includes(currentOrder.status)

  function applyEvent(event: Parameters<typeof apply>[1]) {
    const result = apply(currentOrder.id, event)
    if (!result) setError('Order was not found.')
    else if (!result.ok) setError(t('codeMismatch'))
    else setError('')
  }

  function submitDispute(event: FormEvent) {
    event.preventDefault()
    if (details.trim().length < 10) return setError('Add at least 10 characters so the review team can understand the issue.')
    applyEvent({ type: 'open_dispute', reason: `${reason}: ${details.trim()}` })
  }

  function submitOrderReview(event: FormEvent, productId: string) {
    event.preventDefault()
    const result = submitReview(currentOrder.id, productId, ratings[productId] ?? 5, reviewTexts[productId] ?? '')
    setReviewMessages((previous) => ({
      ...previous,
      [productId]: result === 'submitted' ? t('reviewSubmitted') : result === 'already_reviewed' ? t('alreadyReviewed') : result === 'not_eligible' ? t('reviewRequiresCompletedOrder') : t('reviewInvalid'),
    }))
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/orders" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-primary"><ArrowLeft size={16} />{t('orders')}</Link>
      <PageTitle title={t('order', { id: order.id })} description={vendor ? `From ${vendor.name} · ${date(order.createdAt)}` : date(order.createdAt)} />
      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          <Panel>
            <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-lg font-bold">{t('orders')}</h2><p className="mt-1 text-sm text-muted">{order.lines.reduce((sum, line) => sum + line.quantity, 0)} item(s)</p></div><OrderStatus status={order.status} /></div>
            <div className="mt-5"><OrderProgress status={order.status} /></div>
            {order.status === 'disputed' ? <Banner tone="alert" title={t('disputeOpen')}>Your payment remains on hold while this dispute is reviewed. Target response time: 48 hours.</Banner> : null}
            {order.status === 'refunded' ? <Banner>{t('refundedBody')}</Banner> : null}
          </Panel>
          <Panel>
            <h2 className="font-display text-lg font-bold">{t('deliveryAddress')}</h2>
            <p className="mt-3 text-sm font-medium">{order.address.name}</p>
            <p className="mt-1 text-sm text-muted">{order.address.line}, {order.address.area}, {order.address.city}</p>
            <p className="mt-1 text-sm text-muted">{formatPhone(order.address.phone)}</p>
          </Panel>
          {order.status === 'out_for_delivery' && order.deliveryOtp ? (
            <Panel>
              <h2 className="font-display text-lg font-bold">{t('deliveryCode')}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{t('shareCode')}</p>
              <p className="mt-3 font-display text-3xl font-bold tracking-[0.3em] text-primary">{order.deliveryOtp}</p>
              <form className="mt-5 space-y-4" onSubmit={(event) => { event.preventDefault(); applyEvent({ type: 'confirm_handover', otp }) }}>
                <OtpInput value={otp} onChange={setOtp} label={t('enterCode')} />
                <Button type="submit" disabled={otp.length !== 4}>{t('confirmReceipt')}</Button>
              </form>
            </Panel>
          ) : null}
          {order.status === 'delivered' && order.publishedReleaseAt ? (
            <Panel>
              <h2 className="font-display text-lg font-bold">{t('fundsHeld')}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{t('releasePolicy')}</p>
              <p className="mt-2 text-sm leading-6">{t('releaseAt', { time: date(order.publishedReleaseAt) })}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Button onClick={() => applyEvent({ type: 'release', source: 'buyer' })}>{t('releaseToVendor')}</Button>
                <Button variant="secondary" onClick={() => document.getElementById('dispute-form')?.scrollIntoView({ behavior: 'smooth' })}>{t('reportProblem')}</Button>
              </div>
            </Panel>
          ) : null}
          {order.status === 'released' ? (
            <Panel>
              <h2 className="font-display text-lg font-bold">{t('leaveReview')}</h2>
              <p className="mt-1 text-sm text-muted">{t('verifiedPurchaseOnly')}</p>
              <div className="mt-4 space-y-4">
                {order.lines.map((line) => {
                  const product = products.find((item) => item.id === line.productId)
                  if (!product) return null
                  const alreadyReviewed = reviews[product.id]?.some((review) => review.id === `purchase-${order.id}-${product.id}`)
                  return (
                    <div key={product.id} className="border-t border-line pt-4">
                      <p className="font-medium">{text(product.name)}</p>
                      {alreadyReviewed ? <p className="mt-2 text-sm text-primary">{reviewMessages[product.id] ?? t('alreadyReviewed')}</p> : (
                        <form onSubmit={(event) => submitOrderReview(event, product.id)} className="mt-3 space-y-3">
                          <label className="block"><span className="mb-2 block text-sm font-medium">{t('rating')}</span><select value={ratings[product.id] ?? 5} onChange={(event) => setRatings((previous) => ({ ...previous, [product.id]: Number(event.target.value) }))} className="h-[52px] w-full rounded-control border border-line bg-surface px-4 sm:max-w-40">{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}</select></label>
                          <label className="block"><span className="mb-2 block text-sm font-medium">{t('yourReview')}</span><textarea rows={3} minLength={5} required value={reviewTexts[product.id] ?? ''} onChange={(event) => setReviewTexts((previous) => ({ ...previous, [product.id]: event.target.value }))} className="w-full rounded-control border border-line bg-surface p-3" /></label>
                          {reviewMessages[product.id] ? <p role="status" className="text-sm text-primary">{reviewMessages[product.id]}</p> : null}
                          <Button type="submit">{t('submitReview')}</Button>
                        </form>
                      )}
                    </div>
                  )
                })}
              </div>
            </Panel>
          ) : null}
          {canDispute && order.status !== 'disputed' ? (
            <Panel>
              <h2 className="font-display text-lg font-bold">{t('disputeTitle')}</h2>
              <p className="mt-1 text-sm leading-6 text-muted">{t('disputeBody')}</p>
              <form id="dispute-form" onSubmit={submitDispute} className="mt-4 space-y-3">
                <label className="block"><span className="mb-2 block text-sm font-medium">{t('reason')}</span><select value={reason} onChange={(event) => setReason(event.target.value)} className="h-[52px] w-full rounded-control border border-line bg-surface px-4"><option value="not_delivered">{t('reasonNotDelivered')}</option><option value="not_as_described">{t('reasonNotDescribed')}</option><option value="damaged">{t('reasonDamaged')}</option><option value="missing_items">Missing items</option><option value="other">Other</option></select></label>
                <label className="block"><span className="mb-2 block text-sm font-medium">What happened?</span><textarea value={details} onChange={(event) => setDetails(event.target.value)} rows={4} minLength={10} required className="w-full rounded-control border border-line bg-surface p-3" placeholder="Describe the issue and any evidence you have." /></label>
                <label className="block text-sm"><span className="mb-2 block font-medium">Photo evidence (optional)</span><input type="file" accept="image/*" className="block min-h-11 max-w-full text-sm file:mr-3 file:h-11 file:rounded-control file:border-0 file:bg-soft file:px-3" /><span className="text-xs text-muted">Preview only; uploads are not sent or stored in this demo.</span></label>
                <Button type="submit" variant="secondary">{t('openDispute')}</Button>
              </form>
            </Panel>
          ) : null}
          {error ? <Banner tone="alert">{error}</Banner> : null}
          <Panel>
            <h2 className="font-display text-lg font-bold">{t('transactionRecord')}</h2>
            <p className="mt-2 text-sm text-muted">{t('notLive')}</p>
            <ol className="mt-4 space-y-3">{order.audit.map((entry) => <li key={entry.id} className="flex gap-3 border-l-2 border-line pl-3"><div><p className="text-sm font-medium">{entry.to.replaceAll('_', ' ')}</p><p className="mt-1 text-xs text-muted">{date(entry.at)} · {entry.reason}</p></div></li>)}</ol>
          </Panel>
        </div>
        <aside className="space-y-4">
          <Panel>
            <h2 className="font-display text-lg font-bold">{t('orderSummary')}</h2>
            {order.lines.map((line) => {
              const product = products.find((item) => item.id === line.productId)
              return <div key={line.productId} className="mt-3 flex justify-between gap-3 text-sm"><span>{product ? text(product.name) : line.productId} × {line.quantity}</span><span className="shrink-0 tabular-nums">{formatKes(line.unitKes * line.quantity)}</span></div>
            })}
            <div className="mt-4 flex justify-between border-t border-line pt-3 text-sm"><span>{t('delivery')}</span><span>{formatKes(order.deliveryKes)}</span></div>
            <div className="mt-3 flex justify-between font-semibold"><span>{t('total')}</span><span className="tabular-nums">{formatKes(order.amountKes)}</span></div>
          </Panel>
          <ProtectionCard amount={order.amountKes} compact />
        </aside>
      </div>
    </div>
  )
}

export function PaymentsPage() {
  const { orders } = useApp()
  const t = useT()
  const date = useDateFormatter()
  const payments = orders.filter((order) => order.audit.some((entry) => entry.financial))
  return (
    <div>
      <PageTitle title={t('payments')} description="Held, released, and refunded demo transactions." />
      {payments.length ? <div className="space-y-3">{payments.map((order) => <Link key={order.id} to={`/orders/${order.id}`} className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 hover:bg-soft"><div><p className="font-semibold">{order.id}</p><p className="mt-1 text-sm text-muted">{date(order.createdAt)} · {t('mpesa')}</p></div><div className="text-right"><p className="font-display font-semibold tabular-nums">{formatKes(order.amountKes)}</p><div className="mt-1"><OrderStatus status={order.status} /></div></div></Link>)}</div> : <EmptyState title={t('paymentsEmpty')} body={t('paymentsEmptyBody')} />}
    </div>
  )
}

export function ProfilePage() {
  const { address, locale, setLocale } = useApp()
  const { user, signOutUser } = useAuth()
  const t = useT()
  const [error, setError] = useState('')
  async function signOut() {
    setError('')
    try {
      await signOutUser()
    } catch {
      setError(t('signOutFailed'))
    }
  }
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={t('profile')} description="Your personal details and marketplace preferences." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Panel><h2 className="font-display text-lg font-bold">{t('account')}</h2><p className="mt-3 font-medium">{user?.displayName || user?.email}</p><p className="mt-1 text-sm text-muted">{user?.email}</p><p className="mt-3 text-sm text-muted">{address.line}, {address.area}</p></Panel>
        <Panel><h2 className="font-display text-lg font-bold">{t('language')}</h2><div className="mt-3 grid grid-cols-2 gap-2"><Button variant={locale === 'en' ? 'primary' : 'secondary'} onClick={() => setLocale('en')}>{t('english')}</Button><Button variant={locale === 'sw' ? 'primary' : 'secondary'} onClick={() => setLocale('sw')}>{t('kiswahili')}</Button></div></Panel>
        <Panel><h2 className="font-display text-lg font-bold">Help & support</h2><p className="mt-2 text-sm leading-6 text-muted">For this preview, no support case is sent. Production support channels and privacy terms must be provided by the service operator.</p></Panel>
        <Panel><h2 className="font-display text-lg font-bold">{t('orders')}</h2><Link to="/orders" className="mt-3 inline-flex min-h-11 items-center text-sm text-primary underline">View order history</Link><button type="button" onClick={signOut} className="mt-2 block min-h-11 text-sm text-alert-ink underline">{t('signOut')}</button>{error ? <p role="alert" className="text-sm text-alert-ink">{error}</p> : null}</Panel>
      </div>
    </div>
  )
}

export function SignInPage({ returnTo = '/' }: { returnTo?: string }) {
  const { configured, createAccount, initializationFailed, loading, resetPassword, signInWithEmail, signInWithGoogle, signOutUser, user } = useAuth()
  const { setRole } = useApp()
  const t = useT()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'signIn' | 'register'>('signIn')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  function closeDialog() {
    setRole('buyer')
    navigate('/', { replace: true })
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setRole('buyer')
        navigate('/', { replace: true })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate, setRole])

  function authError(reason: unknown) {
    const code = typeof reason === 'object' && reason !== null && 'code' in reason && typeof reason.code === 'string'
      ? reason.code
      : ''
    const messages: Record<string, MessageKey> = {
      'auth/invalid-credential': 'authInvalidCredential',
      'auth/email-already-in-use': 'authEmailInUse',
      'auth/weak-password': 'authWeakPassword',
      'auth/too-many-requests': 'authTooManyRequests',
      'auth/popup-closed-by-user': 'authPopupClosed',
      'auth/popup-blocked': 'authPopupBlocked',
      'auth/operation-not-allowed': 'authProviderDisabled',
      'auth/unauthorized-domain': 'authDomainNotAuthorized',
      'auth/network-request-failed': 'authNetworkError',
      'auth/invalid-email': 'authInvalidEmail',
    }
    return t(messages[code] ?? 'authGenericError')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    try {
      if (mode === 'register') await createAccount(name, email, password)
      else await signInWithEmail(email, password)
      navigate(returnTo, { replace: true })
    } catch (reason) {
      setError(authError(reason))
    } finally {
      setBusy(false)
    }
  }

  async function googleSignIn() {
    setError('')
    setMessage('')
    setBusy(true)
    try {
      await signInWithGoogle()
      navigate(returnTo, { replace: true })
    } catch (reason) {
      setError(authError(reason))
    } finally {
      setBusy(false)
    }
  }

  async function sendReset() {
    setError('')
    setMessage('')
    if (!email.trim()) return setError(t('authEmailRequired'))
    setBusy(true)
    try {
      await resetPassword(email)
      setMessage(t('authResetSent'))
    } catch (reason) {
      setError(authError(reason))
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    setBusy(true)
    setError('')
    try {
      await signOutUser()
    } catch (reason) {
      setError(authError(reason))
    } finally {
      setBusy(false)
    }
  }

  function switchMode(nextMode: 'signIn' | 'register') {
    setMode(nextMode)
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="sign-in-title" className="my-auto w-full max-w-lg rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h1 id="sign-in-title" className="font-display text-2xl font-bold">{t('signIn')}</h1>
            <p className="mt-2 text-sm leading-6 text-muted">{t('authDescription')}</p>
          </div>
          <button type="button" aria-label={t('close')} onClick={closeDialog} className="grid h-11 w-11 shrink-0 place-items-center rounded-control text-muted hover:bg-soft hover:text-ink"><X size={20} aria-hidden="true" /></button>
        </div>
        {!configured ? <Banner tone="alert" title={t('authConfigMissing')}>{t('authConfigHelp')}</Banner> : null}
        {initializationFailed ? <Banner tone="alert">{t('authInitializationFailed')}</Banner> : null}
        {user ? (
          <div className="space-y-4">
            <p className="text-sm text-muted">{t('signedInAs')} <strong className="text-ink">{user.displayName || user.email}</strong></p>
            <Button className="w-full" onClick={() => navigate(returnTo, { replace: true })}>{t('continue')}</Button>
            <Button variant="secondary" className="w-full" disabled={busy} onClick={signOut}>{t('signOut')}</Button>
          </div>
        ) : (
          <>
            <Button variant="secondary" className="w-full" disabled={!configured || loading || busy} onClick={googleSignIn}>{t('continueWithGoogle')}</Button>
            <div className="my-4 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />{t('orContinueWithEmail')}<span className="h-px flex-1 bg-line" /></div>
            <form onSubmit={submit} className="space-y-4">
              {mode === 'register' ? <TextField id="auth-name" label={t('fullName')} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required disabled={!configured || busy} /> : null}
              <TextField id="auth-email" label={t('email')} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={!configured || busy} />
              <TextField id="auth-password" label={t('password')} type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} required disabled={!configured || busy} />
              <Button type="submit" className="w-full" disabled={!configured || busy}>{busy ? t('pleaseWait') : mode === 'register' ? t('createAccount') : t('signIn')}</Button>
            </form>
            {mode === 'signIn' ? <button type="button" disabled={!configured || busy} onClick={sendReset} className="mt-3 min-h-11 text-sm text-primary underline disabled:opacity-50">{t('forgotPassword')}</button> : null}
            <p className="mt-4 text-sm text-muted">
              {mode === 'register' ? t('alreadyHaveAccount') : t('needAccount')}{' '}
              <button type="button" onClick={() => switchMode(mode === 'register' ? 'signIn' : 'register')} className="font-medium text-primary underline">
                {mode === 'register' ? t('signIn') : t('createAccount')}
              </button>
            </p>
          </>
        )}
        {error ? <p role="alert" className="mt-3 text-sm text-alert-ink">{error}</p> : null}
        {message ? <p role="status" className="mt-3 text-sm text-primary">{message}</p> : null}
      </section>
    </div>
  )
}
