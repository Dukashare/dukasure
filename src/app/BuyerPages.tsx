import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, MapPin, Minus, Plus, Search, ShieldCheck, SlidersHorizontal, Star, Trash2, UserRound, X } from 'lucide-react'
import { ProductCard, ProductGridSkeleton, ProductImage } from '@/components/commerce/ProductCard'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Chip } from '@/components/ui/Chip'
import { TextField } from '@/components/ui/Field'
import { Banner, EmptyState, RetryBanner, Skeleton } from '@/components/ui/Feedback'
import { PendingMark, TrustScore, VerifiedMark } from '@/components/trust/TrustMarks'
import type { CategoryId, Product } from '@/data/catalog'
import { formatUserFacingError, toUserFacingError, type UserFacingError } from '@/lib/errors'
import { DoodleSparkle, DoodleCircle, DoodleEmptyCart, DoodleSearch, DoodlePackage, DoodleDelivery } from "@/components/doodles"
import { formatKes, formatPhone, isKePhone } from '@/lib/format'
import { useApp, useLocaleText, useT } from '@/store/AppState'
import { useAuth } from '@/store/AuthState'
import type { MessageKey } from '@/locales'
import { localeOptions, type Locale } from '@/locales'
import { PageTitle, Panel, StatePill, useDateFormatter } from '@/app/shared'
import { MPesaCheckoutSheet } from '@/components/payments/MPesaCheckoutSheet'
import { OrderParcelTracker } from '@/components/orders/OrderParcelTracker'
import { VariantMOQSelector } from '@/components/commerce/VariantMOQSelector'

const categories: CategoryId[] = ['fashion', 'electronics', 'home', 'beauty', 'kids', 'grocery']

function isProductAvailable(product: Product, listings: Record<string, { status: string }>, vendorStatus: Record<string, { status: string }>) {
  return listings[product.id]?.status === 'approved' && vendorStatus[product.vendorId]?.status === 'verified'
}

function ProductGrid({ items }: { items: Product[] }) {
  const t = useT()
  if (!items.length) return <EmptyState title={t('emptySearch')} body={t('emptySearchBody')} illustration={<DoodleSearch className="text-primary mx-auto mb-3" />} />
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{items.map((product) => <ProductCard key={product.id} product={product} />)}</div>
}

function CategoryName({ category }: { category: CategoryId }) {
  const t = useT()
  const key = category === 'home' ? 'homeCat' : category
  return <>{t(key)}</>
}

export function BuyerHome() {
  const { products, listings, vendors, vendorProfiles, catalogLoading } = useApp()
  const t = useT()
  const text = useLocaleText()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const visible = products.filter((product) => isProductAvailable(product, listings, vendors))
  const popular = visible.slice(0, 4)
  const featuredVendors = Object.values(vendorProfiles).filter((vendor) => vendors[vendor.id]?.status === 'verified').slice(0, 3)

  function search(event: FormEvent) {
    event.preventDefault()
    navigate(`/explore?q=${encodeURIComponent(query)}`)
  }

  return (
    <div className="space-y-9 animate-fade-in-up">
      <section className="hero-glass relative grid grid-cols-1 gap-6 overflow-hidden rounded-card bg-brand p-5 text-on-brand sm:grid-cols-[1.2fr_0.8fr] sm:p-8">
        <DoodleCircle className="absolute -top-4 -right-4 text-on-brand/10 animate-doodle-reveal" size={120} />
        <DoodleSparkle className="absolute top-6 right-12 text-accent animate-doodle-reveal" size={20} />
        <div className="self-center">
          <p className="text-sm font-medium text-on-brand/80">{t('tagline')}</p>
          <h1 className="mt-2 max-w-xl font-display text-3xl font-bold leading-tight sm:text-4xl">{t('marketingHeading')}</h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-on-brand/80">{t('marketingBody')}</p>
          <form onSubmit={search} className="mt-5 flex max-w-xl gap-2 rounded-control bg-input p-1.5 ring-1 ring-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_8px_24px_rgba(3,5,31,0.18)]">
            <label htmlFor="home-search" className="sr-only">{t('searchPlaceholder')}</label>
            <Search size={19} className="ml-2 mt-3 shrink-0 text-muted" aria-hidden="true" />
            <input id="home-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('searchPlaceholder')} className="h-10 min-w-0 flex-1 text-sm text-ink outline-none" />
            <Button type="submit" className="h-11 px-4">{t('explore')}</Button>
          </form>
        </div>
        <div className="flex flex-col justify-center rounded-card border border-white/10 bg-white/[0.07] p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-on-brand/70">Shop with confidence</p>
          <p className="mt-2 font-display text-xl font-bold">A better way to buy local.</p>
          <div className="mt-5 grid gap-3 text-sm text-on-brand/85">
            <p className="flex items-center gap-2"><ShieldCheck size={17} className="text-accent" />Verified sellers and protected orders</p>
            <p className="flex items-center gap-2"><MapPin size={17} className="text-accent" />Find shops across Nairobi</p>
            <p className="flex items-center gap-2"><ArrowRight size={17} className="text-accent" />Pay securely with M-PESA</p>
          </div>
          <Link to="/explore" className="mt-5 inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-white/20 bg-white/10 px-4 text-sm font-semibold hover:bg-white/15">Explore the marketplace <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      </section>
      <div className="-mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl border border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)] px-3 py-2 text-xs font-semibold text-gold-ink sm:mx-3"><span className="inline-flex items-center gap-1.5"><ShieldCheck size={15} aria-hidden="true" />Verified sellers</span><span aria-hidden="true">·</span><span>M-PESA STK Push</span><span aria-hidden="true">·</span><span>72h claim target</span></div>

      <section aria-label="Shop by category" className="scroll-row -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {categories.slice(0, 5).map((category) => (
          <Link key={category} to={`/explore?category=${category}`} className="glass-panel group flex min-h-[4.5rem] min-w-[8.5rem] flex-1 items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-semibold transition-all hover:-translate-y-0.5 hover:border-primary/30">
            <CategoryName category={category} /><ArrowRight size={16} className="shrink-0 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        ))}
      </section>

      <section aria-label={t('products')}>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{t('today')}</p><h2 className="mt-1 font-display text-xl font-bold">Latest listings</h2></div>
          <Link to="/explore" className="text-sm font-medium text-primary underline">{t('seeAll')}</Link>
        </div>
        {catalogLoading && !products.length ? <ProductGridSkeleton /> : popular.length ? <ProductGrid items={popular} /> : <EmptyState title={t('noLiveProducts')} body={t('emptySearchBody')} illustration={<DoodlePackage className="text-primary mx-auto mb-3" />} />}
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{t('verified')}</p><h2 className="mt-1 font-display text-xl font-bold">{t('localSellers')}</h2></div>
          <Link to="/explore" className="text-sm font-medium text-primary underline">{t('seeAll')}</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {catalogLoading && !Object.keys(vendorProfiles).length ? Array.from({ length: 3 }, (_, index) => <div key={index} className="glass-skeleton-card p-4"><Skeleton className="h-5 w-3/5 rounded" /><Skeleton className="mt-3 h-4 w-2/5 rounded" /><Skeleton className="mt-5 h-12 w-full rounded" /></div>) : featuredVendors.map((vendor) => {
            const ratedProducts = products.filter((product) => product.vendorId === vendor.id && product.reviewCount > 0)
            const ratingCount = ratedProducts.reduce((sum, product) => sum + product.reviewCount, 0)
            const averageRating = ratingCount ? ratedProducts.reduce((sum, product) => sum + product.rating * product.reviewCount, 0) / ratingCount : null
            const shopListings = products.filter((product) => product.vendorId === vendor.id && listings[product.id]?.status === 'approved')
            return <Link key={vendor.id} to={`/vendors/${vendor.id}`} aria-label={`Visit ${vendor.name} shop`} className="glass-panel group flex h-full flex-col rounded-2xl border border-line bg-surface p-4 shadow-card transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-primary/40">
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="break-words font-display text-lg font-bold">{vendor.name}</h3><p className="mt-1 inline-flex items-center gap-1 text-sm text-muted"><MapPin size={14} aria-hidden="true" />{vendor.city}</p></div><VerifiedMark compact /></div>
              {averageRating !== null ? <p className="mt-3 inline-flex items-center gap-1 rounded-full border border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)] px-2.5 py-1 text-xs font-semibold text-gold-ink"><Star size={13} className="fill-accent text-accent" aria-hidden="true" />{averageRating.toFixed(1)} <span className="font-normal">· {ratingCount} {t('reviews').toLocaleLowerCase()}</span></p> : null}
              <p className="mt-3 line-clamp-2 flex-1 text-sm leading-6 text-muted">{text(vendor.bio)}</p>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs"><span className="text-muted">{shopListings.length} {t('sellerListings').toLocaleLowerCase()}</span><span className="inline-flex items-center gap-1 font-semibold text-primary">Visit shop <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span></div>
              {vendor.trustScore != null ? <div className="mt-3"><TrustScore score={vendor.trustScore} /></div> : null}
            </Link>
          })}
        </div>
      </section>

      <p className="text-center text-xs text-muted">{t('liveMarketplace')}</p>
    </div>
  )
}

export function ExplorePage() {
  const { products, listings, vendors, vendorProfiles, catalogLoading } = useApp()
  const t = useT()
  const text = useLocaleText()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [category, setCategory] = useState(params.get('category') ?? '')
  const [verifiedOnly, setVerifiedOnly] = useState(true)
  const [sort, setSort] = useState('relevance')
  const [maxPrice, setMaxPrice] = useState('')
  const [gradeFilter, setGradeFilter] = useState('')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [areaFilter, setAreaFilter] = useState('')
  const [ratingOnly, setRatingOnly] = useState(false)
  const [filterSheetOpen, setFilterSheetOpen] = useState(false)
  const areas = [...new Set(Object.values(vendorProfiles).map((vendor) => vendor.city).filter(Boolean))].sort()
  useEffect(() => {
    if (!filterSheetOpen) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setFilterSheetOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [filterSheetOpen])
  const filtered = products.filter((product) => {
    const vendor = vendorProfiles[product.vendorId]
    if (listings[product.id]?.status !== 'approved') return false
    const needle = query.trim().toLocaleLowerCase()
    const matchesText = !needle || `${text(product.name)} ${text(product.description)} ${vendor?.name ?? ''}`.toLocaleLowerCase().includes(needle)
    const availableGrades = (product.qualityGrades ?? []).filter((grade) => grade.stock > 0)
    const matchingGrades = availableGrades.filter((grade) =>
      (!gradeFilter || grade.name.toLocaleLowerCase() === gradeFilter.toLocaleLowerCase())
      && (!maxPrice || grade.priceKes <= Number(maxPrice)))
    return matchesText
      && (!category || product.category === category)
      && (!areaFilter || vendor?.city === areaFilter)
      && (!ratingOnly || product.rating >= 4.5)
      && (!verifiedOnly || vendors[product.vendorId]?.status === 'verified')
      && (!inStockOnly || (product.gradingEnabled ? availableGrades.length > 0 : product.stock > 0))
      && (product.gradingEnabled
        ? matchingGrades.length > 0
        : (!gradeFilter && (!maxPrice || product.priceKes <= Number(maxPrice))))
  })
  function pricesForSort(product: Product) {
    if (!product.gradingEnabled) return [product.priceKes]
    return (product.qualityGrades ?? []).filter((grade) => grade.stock > 0
      && (!gradeFilter || grade.name.toLocaleLowerCase() === gradeFilter.toLocaleLowerCase())
      && (!maxPrice || grade.priceKes <= Number(maxPrice))).map((grade) => grade.priceKes)
  }
  const sorted = useMemo(() => [...filtered].sort((a, b) => {
    if (sort === 'price-low') return Math.min(...pricesForSort(a)) - Math.min(...pricesForSort(b))
    if (sort === 'price-high') return Math.max(...pricesForSort(b)) - Math.max(...pricesForSort(a))
    if (sort === 'newest') return products.indexOf(b) - products.indexOf(a)
    if (sort === 'rating') return b.rating - a.rating || b.reviewCount - a.reviewCount
    if (sort === 'popular') return Number(b.popular) - Number(a.popular) || b.reviewCount - a.reviewCount
    return Number(b.popular) - Number(a.popular)
  }), [filtered, products, sort])

  const activeFilterCount = [Boolean(query.trim()), Boolean(category), Boolean(maxPrice), Boolean(gradeFilter), Boolean(areaFilter), ratingOnly, verifiedOnly, inStockOnly].filter(Boolean).length

  function clearFilters() {
    setQuery('')
    setMaxPrice('')
    setGradeFilter('')
    setAreaFilter('')
    setRatingOnly(false)
    setVerifiedOnly(false)
    setInStockOnly(false)
    selectCategory('')
    setSort('relevance')
  }

  function selectCategory(next: string) {
    setCategory(next)
    setParams((current) => {
      const updated = new URLSearchParams(current)
      if (next) updated.set('category', next)
      else updated.delete('category')
      return updated
    })
  }

  return (
    <div>
      <PageTitle title={t('explore')} description="Search verified local sellers and compare products before you buy." />
      <div className="glass-panel sticky top-14 z-20 mb-4 rounded-2xl border border-line p-2 sm:top-[76px]">
      <div className="scroll-row flex gap-1 overflow-x-auto rounded-control bg-soft p-1" role="tablist" aria-label={t('category')}>
        <button type="button" role="tab" aria-selected={!category} onClick={() => selectCategory('')} className={`relative min-h-11 shrink-0 rounded-control px-4 text-sm transition-colors duration-200 ${!category ? 'bg-surface text-primary shadow-card' : 'text-muted'}`}>{t('allCategories')}</button>
        {categories.map((item) => (
          <button key={item} type="button" role="tab" aria-selected={category === item} onClick={() => selectCategory(item)} className={`relative min-h-11 shrink-0 rounded-control px-4 text-sm transition-colors duration-200 ${category === item ? 'bg-surface text-primary shadow-card' : 'text-muted'}`}>
            <CategoryName category={item} />
          </button>
        ))}
      </div>
      <div className="scroll-row mt-2 flex items-center gap-2 overflow-x-auto pb-1">
        <button type="button" onClick={() => { setSort('popular'); setMaxPrice(''); setInStockOnly(false) }} aria-pressed={sort === 'popular'} className={`min-h-10 shrink-0 rounded-full border px-3 text-xs font-semibold ${sort === 'popular' ? 'border-brand bg-brand text-on-brand' : 'border-line bg-surface text-muted'}`}>{t('popular')}</button>
        <button type="button" onClick={() => setMaxPrice(maxPrice === '5000' ? '' : '5000')} aria-pressed={maxPrice === '5000'} className={`min-h-10 shrink-0 rounded-full border px-3 text-xs font-semibold ${maxPrice === '5000' ? 'border-brand bg-brand text-on-brand' : 'border-line bg-surface text-muted'}`}>{t('under5000')}</button>
        <button type="button" onClick={() => setInStockOnly((value) => !value)} aria-pressed={inStockOnly} className={`min-h-10 shrink-0 rounded-full border px-3 text-xs font-semibold ${inStockOnly ? 'border-brand bg-brand text-on-brand' : 'border-line bg-surface text-muted'}`}>{t('inStockOnly')}</button>
        <button type="button" onClick={() => setRatingOnly((value) => !value)} aria-pressed={ratingOnly} className={`min-h-10 shrink-0 rounded-full border px-3 text-xs font-semibold ${ratingOnly ? 'border-brand bg-brand text-on-brand' : 'border-line bg-surface text-muted'}`}>{t('topRated')} · 4.5+</button>
        <button type="button" onClick={() => setFilterSheetOpen(true)} className="ml-auto inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3 text-xs font-semibold text-ink lg:hidden"><SlidersHorizontal size={15} aria-hidden="true" />Filters{activeFilterCount ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[10px] text-on-brand">{activeFilterCount}</span> : null}</button>
      </div>
      </div>
      <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-5">
      <div className={filterSheetOpen ? 'fixed inset-0 z-50 flex items-end bg-overlay/40 lg:sticky lg:top-24 lg:block lg:bg-transparent' : 'hidden lg:sticky lg:top-24 lg:block'} onMouseDown={(event) => { if (event.target === event.currentTarget) setFilterSheetOpen(false) }}>
      <Panel className={`mb-5 w-full overflow-y-auto lg:mb-0 ${filterSheetOpen ? 'shopper-menu-sheet max-h-[88dvh] rounded-b-none sm:rounded-b-card lg:max-h-[calc(100dvh-7rem)]' : 'hidden lg:block'}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{t('quickFilters')}</h2><div className="flex items-center gap-2"><button type="button" onClick={clearFilters} className="min-h-10 px-2 text-sm font-medium text-primary underline">{t('clearFilters')} {activeFilterCount ? `(${activeFilterCount})` : ''}</button><button type="button" onClick={() => setFilterSheetOpen(false)} aria-label={t('close')} className="grid h-10 w-10 place-items-center rounded-full border border-line lg:hidden"><X size={17} /></button></div></div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{t('quickFilters')}</h2><button type="button" onClick={clearFilters} className="min-h-10 px-2 text-sm font-medium text-primary underline">{t('clearFilters')} {activeFilterCount ? `(${activeFilterCount})` : ''}</button></div>
        <div className="mb-4 flex flex-wrap gap-2" aria-label={t('quickPrice')}>
          {[['', 'anyPrice'], ['1000', 'under1000'], ['5000', 'under5000']].map(([value, label]) => <button key={value || 'all'} type="button" aria-pressed={maxPrice === value} onClick={() => setMaxPrice(value)} className={`min-h-10 rounded-full border px-3 text-xs font-semibold transition ${maxPrice === value ? 'border-brand bg-brand text-on-brand' : 'border-line bg-surface text-muted hover:text-primary'}`}>{t(label as MessageKey)}</button>)}
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-2" aria-label={t('sortBy')}><span className="mr-1 text-xs font-semibold text-muted">{t('sortBy')}:</span>{[['relevance', 'relevance'], ['popular', 'popular'], ['rating', 'topRated'], ['newest', 'newest'], ['price-low', 'priceLowToHigh']].map(([value, label]) => <button key={value} type="button" aria-pressed={sort === value} onClick={() => setSort(value)} className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${sort === value ? 'border-brand bg-trust text-primary' : 'border-line text-muted hover:text-primary'}`}>{t(label as MessageKey)}</button>)}</div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <TextField id="explore-search" label={t('searchPrompt')} placeholder={t('searchPlaceholder')} value={query} onChange={(event) => setQuery(event.target.value)} />
          <label className="block"><span className="mb-2 block text-sm font-medium">{t('category')}</span><select value={category} onChange={(event) => selectCategory(event.target.value)} className="h-[52px] w-full rounded-control border border-line bg-surface px-4"><option value="">{t('allCategories')}</option>{categories.map((item) => <option key={item} value={item}>{text({ en: item === 'home' ? 'Home' : item[0].toUpperCase() + item.slice(1), sw: item === 'home' ? 'Nyumba' : item })}</option>)}</select></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">{t('maxPrice')}</span><input type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder={t('anyPrice')} className="h-[48px] w-full rounded-control border border-line bg-surface px-4" /><input aria-label="Maximum price range" type="range" min="0" max="15000" step="250" value={Math.min(Number(maxPrice) || 15000, 15000)} onChange={(event) => setMaxPrice(event.target.value === '15000' ? '' : event.target.value)} className="mt-2 h-6 w-full accent-primary" /><span className="flex justify-between text-[10px] text-muted"><span>KES 0</span><span>KES 15,000+</span></span></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">{t('sortBy')}</span><select value={sort} onChange={(event) => setSort(event.target.value)} className="h-[52px] w-full rounded-control border border-line bg-surface px-4"><option value="relevance">{t('relevance')}</option><option value="popular">{t('popular')}</option><option value="rating">{t('topRated')}</option><option value="newest">{t('newest')}</option><option value="price-low">{t('priceLowToHigh')}</option><option value="price-high">{t('priceHighToLow')}</option></select></label>
          <label className="block"><span className="mb-2 block text-sm font-medium">Quality grade</span><select value={gradeFilter} onChange={(event) => setGradeFilter(event.target.value)} className="h-[52px] w-full rounded-control border border-line bg-surface px-4"><option value="">All grades</option>{[...new Set(products.flatMap((product) => (product.qualityGrades ?? []).filter((grade) => grade.stock > 0).map((grade) => grade.name)))].map((grade) => <option key={grade} value={grade}>{grade}</option>)}</select></label>
        </div>
        <label className="mt-3 block"><span className="mb-2 block text-sm font-medium">Location</span><select value={areaFilter} onChange={(event) => setAreaFilter(event.target.value)} className="h-[48px] w-full rounded-control border border-line bg-surface px-3"><option value="">All areas</option>{areas.map((area) => <option key={area} value={area}>{area}</option>)}</select></label>
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1"><label className="inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={verifiedOnly} onChange={(event) => setVerifiedOnly(event.target.checked)} className="h-4 w-4 accent-primary" />{t('verifiedOnly')}</label><label className="inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={inStockOnly} onChange={(event) => setInStockOnly(event.target.checked)} className="h-4 w-4 accent-primary" />{t('inStockOnly')}</label></div>
        <label className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={ratingOnly} onChange={(event) => setRatingOnly(event.target.checked)} className="h-4 w-4 accent-primary" />{t('topRated')} · 4.5+</label>
        <button type="button" onClick={() => setFilterSheetOpen(false)} className="sticky bottom-0 mt-3 min-h-12 w-full rounded-control bg-brand px-4 text-sm font-semibold text-on-brand shadow-card lg:hidden">Show {sorted.length} {t('results').toLocaleLowerCase()}</button>
      </Panel>
      </div>
      <div>
      <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">{t('results')} <span className="font-normal text-muted">({sorted.length})</span></h2></div>
      {catalogLoading && !products.length ? <ProductGridSkeleton count={8} /> : sorted.length ? <ProductGrid items={sorted} /> : <EmptyState title={t('emptySearch')} body={t('emptySearchBody')} action={<div className="flex flex-wrap justify-center gap-3"><button type="button" onClick={clearFilters} className="inline-flex min-h-11 items-center rounded-full bg-brand px-4 font-semibold text-on-brand">{t('clearFilters')}</button><Link to="/explore?category=home" className="inline-flex min-h-11 items-center rounded-full border border-line bg-[var(--glass-control)] px-4 font-semibold text-primary">{t('homeCat')}</Link><Link to="/explore?category=electronics" className="inline-flex min-h-11 items-center rounded-full border border-line bg-[var(--glass-control)] px-4 font-semibold text-primary">{t('electronics')}</Link></div>} />}
      </div>
      </div>
    </div>
  )
}

export function ProductPage() {
  const { productId } = useParams()
  const { addToCart, products, vendors, listings, reviews, vendorProfiles, catalogLoading } = useApp()
  const t = useT()
  const text = useLocaleText()
  const date = useDateFormatter()
  const navigate = useNavigate()
  const [notice, setNotice] = useState('')
  const [selectedGradeId, setSelectedGradeId] = useState<string>()
  const [gradeQuantity, setGradeQuantity] = useState(1)
  useEffect(() => { setSelectedGradeId(undefined); setGradeQuantity(1) }, [productId])
  const product = products.find((item) => item.id === productId)
  const availableGrades = (product?.qualityGrades ?? []).filter((grade) => grade.stock > 0)
  const selectedGrade = availableGrades.find((grade) => grade.id === selectedGradeId) ?? availableGrades[0]
  useEffect(() => {
    if (product?.gradingEnabled) setGradeQuantity(selectedGrade?.minimumOrderQuantity ?? 1)
  }, [product?.id, product?.gradingEnabled, selectedGrade?.id, selectedGrade?.minimumOrderQuantity])
  if (!product && catalogLoading) return <div role="status" aria-label="Loading product details" className="mx-auto max-w-5xl grid gap-6 sm:grid-cols-2"><div className="glass-skeleton-card"><Skeleton className="aspect-square" /></div><div className="glass-skeleton-card space-y-4 p-5"><Skeleton className="h-5 w-1/3 rounded" /><Skeleton className="h-8 w-4/5 rounded" /><Skeleton className="h-7 w-2/5 rounded" /><Skeleton className="h-20 w-full rounded" /><Skeleton className="h-12 w-full rounded-control" /></div></div>
  if (!product) return <EmptyState title={t('emptySearch')} body={t('emptySearchBody')} action={<Link to="/explore" className="text-primary underline">{t('browse')}</Link>} illustration={<DoodleSearch className="text-primary mx-auto mb-3" />} />
  const currentProduct = product
  const vendor = vendorProfiles[currentProduct.vendorId]
  if (!vendor) return <EmptyState title={t('sellerUnavailable')} body={t('productUnavailable')} illustration={<DoodlePackage className="text-primary mx-auto mb-3" />} />
  const productReviews = [...currentProduct.reviews, ...(reviews[currentProduct.id] ?? [])]
  const reviewCount = currentProduct.reviewCount + (reviews[currentProduct.id]?.length ?? 0)
  const reviewRating = reviewCount
    ? (currentProduct.rating * currentProduct.reviewCount + (reviews[currentProduct.id] ?? []).reduce((sum, review) => sum + review.rating, 0)) / reviewCount
    : null
  const reviewDistribution = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: productReviews.filter((review) => Math.round(review.rating) === stars).length }))
  const maxReviewCount = Math.max(1, ...reviewDistribution.map((item) => item.count))
  const verified = vendors[vendor.id]?.status === 'verified'
  const vendorProducts = products.filter((item) => item.vendorId === vendor.id && item.reviewCount > 0)
  const vendorReviewCount = vendorProducts.reduce((sum, item) => sum + item.reviewCount, 0)
  const vendorRating = vendorReviewCount ? vendorProducts.reduce((sum, item) => sum + item.rating * item.reviewCount, 0) / vendorReviewCount : null
  const available = listings[currentProduct.id]?.status === 'approved' && verified
    && (currentProduct.gradingEnabled ? Boolean(selectedGrade?.stock) : currentProduct.stock > 0)

  function add(buyNow: boolean) {
    const result = addToCart(currentProduct.id, selectedGrade?.id, currentProduct.gradingEnabled ? gradeQuantity : 1)
    if (result === 'added') {
      setNotice(t('added'))
      if (buyNow) navigate('/cart')
    } else if (result === 'different_vendor') {
      setNotice(t('differentSellerCart'))
    } else if (result === 'vendor_unverified') {
      setNotice(t('checkoutClosed'))
    } else if (result === 'listing_unavailable') {
      setNotice(t('listingUnavailable'))
    } else if (result === 'invalid_grade') {
      setNotice('Choose an available, approved quality grade first.')
    } else {
      setNotice(t('outOfStock'))
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/explore" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-primary"><ArrowLeft size={16} aria-hidden="true" />{t('back')}</Link>
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-8">
        <ProductImage src={currentProduct.image} alt={text(currentProduct.name)} />
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-wrap items-center gap-2">
            {verified ? <VerifiedMark /> : <PendingMark />}
            {verified && vendor.trustScore != null ? <TrustScore score={vendor.trustScore} /> : null}
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold sm:text-3xl">{text(currentProduct.name)}</h1>
          <div className="mt-3"><PriceBlock amount={currentProduct.gradingEnabled ? selectedGrade?.priceKes ?? currentProduct.priceKes : currentProduct.priceKes} /></div>
          <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Star size={16} className="fill-accent text-accent" aria-hidden="true" />{reviewRating ? `${reviewRating.toFixed(1)} (${reviewCount} ${t('reviews').toLocaleLowerCase()})` : t('noReviews')}</p>
          <p className="mt-4 leading-7 text-muted">{text(currentProduct.description)}</p>
          <div className="mt-4 grid gap-2 rounded-2xl border border-line bg-[var(--glass-control)] p-3 text-sm sm:grid-cols-2">
            <p className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-primary" /><span><strong className="block">Delivery estimate</strong><span className="text-muted">{vendor.city.toLocaleLowerCase().includes('nairobi') ? 'Same-day in Nairobi · 1–2 days nationwide' : '1–2 days nationwide'}</span></span></p>
            <p className="flex items-start gap-2"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-gold-ink" /><span><strong className="block">DukaSure Protected</strong><span className="text-muted">Payment held securely until delivery</span></span></p>
          </div>
          {currentProduct.gradingEnabled ? (
            <section className="mt-5" aria-labelledby="quality-grade-heading">
              <h2 id="quality-grade-heading" className="font-display text-lg font-bold">Choose quality grade</h2>
              {!availableGrades.length ? <p role="status" className="mt-2 text-sm text-muted">No approved grade is currently available.</p> : (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {availableGrades.map((grade) => (
                    <button key={grade.id} type="button" onClick={() => setSelectedGradeId(grade.id)} aria-pressed={selectedGrade?.id === grade.id}
                    className={`glass-panel min-h-24 rounded-2xl border p-3 text-left transition-all duration-200 ${selectedGrade?.id === grade.id ? 'border-primary bg-trust ring-1 ring-primary' : 'border-line bg-surface hover:-translate-y-0.5 hover:border-primary/40'}`}>
                      <span className="flex items-start justify-between gap-2"><strong>{grade.name}</strong><strong className="tabular-nums">{formatKes(grade.priceKes)}</strong></span>
                      <span className="mt-1 block text-xs text-muted">{text(grade.description)}</span>
                      <span className="mt-2 block text-xs text-muted">{grade.stock} available · minimum {grade.minimumOrderQuantity}</span>
                    </button>
                  ))}
                </div>
              )}
              {selectedGrade ? <>
                <details className="mt-4 rounded-card border border-line bg-canvas p-3 text-sm">
                  <summary className="flex min-h-11 cursor-pointer items-center font-semibold marker:text-primary">What you get with this grade</summary>
                  <div className="space-y-2 pb-1 text-muted">
                    <p>{text(selectedGrade.conditionDetails)}</p>
                    {selectedGrade.includedItems.length ? <p><span className="font-medium text-ink">Included:</span> {selectedGrade.includedItems.join(', ')}</p> : null}
                    {(selectedGrade.warrantyDetails.en || selectedGrade.warrantyDetails.sw) ? <p><span className="font-medium text-ink">Warranty:</span> {text(selectedGrade.warrantyDetails)}</p> : null}
                    {(selectedGrade.returnConditions.en || selectedGrade.returnConditions.sw) ? <p><span className="font-medium text-ink">Returns:</span> {text(selectedGrade.returnConditions)}</p> : null}
                  </div>
                </details>
                {selectedGrade.images.length ? <div className="mt-3 flex gap-2 overflow-x-auto">{selectedGrade.images.map((image) => <img key={image} src={image} alt={`${selectedGrade.name} condition`} className="h-20 w-20 rounded-control object-cover" />)}</div> : null}
                <div className="mt-3"><VariantMOQSelector stock={Math.min(selectedGrade.stock, 100)} moq={selectedGrade.minimumOrderQuantity} quantity={gradeQuantity} unitKes={selectedGrade.priceKes} onQuantityChange={setGradeQuantity} /></div>
              </> : null}
            </section>
          ) : <p className={`mt-4 text-sm font-medium ${currentProduct.stock < 5 ? 'text-warning' : 'text-primary'}`}>{t(currentProduct.stock < 5 ? 'lowStock' : 'inStock', { count: currentProduct.stock })}</p>}
          <Link to={`/vendors/${vendor.id}`} className="glass-panel mt-4 block rounded-card border border-line bg-surface p-4 hover:bg-soft">
            <span className="flex items-center justify-between gap-2"><span className="text-xs text-muted">{t('vendor')}</span>{verified ? <VerifiedMark compact /> : <PendingMark />}</span>
            <span className="mt-2 flex items-center justify-between gap-2 font-semibold">{vendor.name}<ArrowRight size={16} aria-hidden="true" /></span>
            <span className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">{vendor.city}{vendorRating !== null ? <span className="inline-flex items-center gap-1 rounded-full border border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)] px-2 py-1 text-xs font-semibold text-gold-ink"><Star size={12} className="fill-accent text-accent" aria-hidden="true" />{vendorRating.toFixed(1)} · {vendorReviewCount} {t('reviews').toLocaleLowerCase()}</span> : null}</span>
          </Link>
          <p className="mt-4 rounded-control border border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)] p-3 text-sm leading-6 text-gold-ink">7-day return window · DukaSure Protected · M-PESA refund support</p>
          {!available ? <Banner tone="alert" title={!verified ? t('checkoutClosed') : currentProduct.stock < 1 ? t('outOfStock') : t('listingUnavailable')}>{!verified ? vendors[vendor.id]?.note || 'Seller verification is pending.' : null}</Banner> : null}
          {notice ? <p role="status" className="mt-3 text-sm text-primary">{notice}</p> : null}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Button disabled={!available} onClick={() => add(false)}>{t('addToCart')}</Button>
            <Button variant="secondary" disabled={!available} onClick={() => add(true)}>{t('buyNow')}</Button>
          </div>
        </div>
      </div>
      <section className="mt-9">
        <h2 className="mb-3 font-display text-xl font-bold">{t('reviews')}</h2>
        {productReviews.length ? <div className="mb-4 grid gap-2 rounded-card border border-line bg-[var(--glass-control)] p-4 sm:grid-cols-2">{reviewDistribution.map((item) => <div key={item.stars} className="flex items-center gap-2 text-xs"><span className="w-9 shrink-0 tabular-nums">{item.stars} ★</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-soft"><span className="block h-full rounded-full bg-accent" style={{ width: `${(item.count / maxReviewCount) * 100}%` }} /></span><span className="w-6 text-right tabular-nums">{item.count}</span></div>)}</div> : null}
        {productReviews.length ? <div className="grid gap-3 sm:grid-cols-2">{productReviews.map((review) => <Panel key={review.id}><div className="flex justify-between gap-2"><strong>{review.author}</strong><span className="inline-flex items-center gap-1 text-sm"><Star size={14} className="fill-accent text-accent" aria-hidden="true" />{review.rating}</span></div><p className="mt-2 text-sm leading-6 text-muted">{review.verifiedPurchase && review.language ? review.text[review.language] : text(review.text)}</p><p className="mt-2 text-xs text-muted">{date(review.date)}{review.verifiedPurchase ? ` · ${t('verifiedPurchase')}` : ''}</p></Panel>)}</div> : <p className="text-sm text-muted">{t('noReviews')}</p>}
      </section>
    </div>
  )
}

function PriceBlock({ amount }: { amount: number }) {
  return <p className="font-display text-3xl font-bold tabular-nums">{formatKes(amount)}</p>
}

export function VendorProfilePage() {
  const { vendorId } = useParams()
  const { products, vendors: states, vendorProfiles, catalogLoading } = useApp()
  const text = useLocaleText()
  const t = useT()
  const date = useDateFormatter()
  const [vendorTab, setVendorTab] = useState<'all' | 'top' | 'reviews' | 'policies'>('all')
  const vendor = vendorId ? vendorProfiles[vendorId] : undefined
  if (!vendor && catalogLoading) return <div role="status" aria-label="Loading seller profile" className="mx-auto max-w-5xl grid gap-4 md:grid-cols-[1fr_19rem]"><div className="glass-skeleton-card space-y-4 p-5"><Skeleton className="h-7 w-2/5 rounded" /><Skeleton className="h-5 w-1/3 rounded" /><Skeleton className="h-20 w-full rounded" /></div><div className="glass-skeleton-card p-5"><Skeleton className="h-28 w-full rounded" /></div></div>
  if (!vendor) return <EmptyState title="Seller not found" body="This seller profile is not available." illustration={<DoodlePackage className="text-primary mx-auto mb-3" />} />
  const verified = states[vendor.id]?.status === 'verified'
  const listings = products.filter((product) => product.vendorId === vendor.id && product.id)
  const ratedProducts = listings.filter((product) => product.reviewCount > 0)
  const ratingCount = ratedProducts.reduce((sum, product) => sum + product.reviewCount, 0)
  const averageRating = ratingCount ? ratedProducts.reduce((sum, product) => sum + product.rating * product.reviewCount, 0) / ratingCount : null
  const vendorReviews = listings.flatMap((product) => product.reviews.filter((review) => review.verifiedPurchase).map((review) => ({ product, review })))
  const returnPolicies = listings.flatMap((product) => (product.qualityGrades ?? []).filter((grade) => grade.returnConditions.en || grade.returnConditions.sw).map((grade) => ({ product, grade })))
  const shopCategories = [...new Set(listings.map((product) => product.category))]
  const initials = vendor.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase()
  return (
    <div className="mx-auto max-w-6xl">
      <Panel className="overflow-hidden p-0">
        <div className="bg-gradient-to-r from-primary/10 via-accent/10 to-trust/70 px-5 py-4 sm:px-7" aria-hidden="true" />
        <div className="grid gap-5 p-5 sm:p-7 md:grid-cols-[1fr_auto] md:items-center">
          <div className="flex min-w-0 items-start gap-4">
            <div role="img" aria-label={`${vendor.name} initials`} className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-white/80 bg-brand text-xl font-bold text-on-brand shadow-[0_1px_0_rgba(255,255,255,0.7)] ring-1 ring-line sm:h-20 sm:w-20 sm:text-2xl">{initials}</div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">{verified ? <VerifiedMark /> : <PendingMark />}{verified && vendor.trustScore != null ? <TrustScore score={vendor.trustScore} /> : null}</div>
              <h1 className="mt-3 break-words font-display text-3xl font-bold tracking-tight sm:text-4xl">{vendor.name}</h1>
              {shopCategories.length ? <div className="mt-2 flex flex-wrap gap-1.5">{shopCategories.map((category) => <span key={category} className="rounded-full border border-line bg-[var(--glass-control)] px-2.5 py-1 text-xs font-medium"><CategoryName category={category} /></span>)}</div> : null}
              {vendor.city ? <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-muted"><MapPin size={15} aria-hidden="true" />{vendor.city}</p> : null}
              {text(vendor.bio) ? <p className="mt-3 line-clamp-2 max-w-3xl text-sm leading-6 text-muted">{text(vendor.bio)}</p> : null}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">{vendor.since ? <span>Selling on DukaSure since {vendor.since}</span> : null}<span className="inline-flex items-center gap-1"><ShieldCheck size={13} aria-hidden="true" />M-PESA STK Push supported</span></div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 md:max-w-64 md:justify-end">
            <div className="min-w-28 rounded-2xl border border-line bg-[var(--glass-control)] px-4 py-3"><p className="font-display text-xl font-bold tabular-nums">{listings.length}</p><p className="mt-0.5 text-xs text-muted">{t('sellerListings')}</p></div>
            {averageRating !== null ? <div className="min-w-28 rounded-2xl border border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)] px-4 py-3"><p className="inline-flex items-center gap-1 font-display text-xl font-bold tabular-nums text-gold-ink"><Star size={16} className="fill-accent text-accent" aria-hidden="true" />{averageRating.toFixed(1)}</p><p className="mt-0.5 text-xs text-gold-ink">{ratingCount} {t('reviews').toLocaleLowerCase()}</p></div> : null}
          </div>
        </div>
        {!verified ? <div className="px-5 pb-5 sm:px-7 sm:pb-7"><Banner tone="alert" title={t('pendingReview')}>{states[vendor.id]?.note || 'Identity and business details are still being reviewed.'}</Banner></div> : null}
      </Panel>
      <section className="mt-8">
        <div className="scroll-row mb-4 flex gap-1 overflow-x-auto rounded-full border border-line bg-[var(--glass-control)] p-1" role="tablist" aria-label="Seller content">
          {([['all', 'All Products'], ['top', 'Top Rated'], ['reviews', 'Reviews'], ['policies', 'Policies']] as const).map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={vendorTab === value} onClick={() => setVendorTab(value)} className={`min-h-10 shrink-0 rounded-full px-4 text-xs font-semibold ${vendorTab === value ? 'bg-surface text-primary shadow-card' : 'text-muted'}`}>{label}</button>)}
        </div>
        {vendorTab === 'all' ? <ProductGrid items={listings} /> : null}
        {vendorTab === 'top' ? <ProductGrid items={[...listings].filter((product) => product.reviewCount > 0).sort((a, b) => b.rating - a.rating)} /> : null}
        {vendorTab === 'reviews' ? vendorReviews.length ? <div className="grid gap-3 sm:grid-cols-2">{vendorReviews.map(({ product, review }) => <Panel key={`${product.id}-${review.id}`}><div className="flex gap-3">{product.image ? <img src={product.image} alt={text(product.name)} className="h-14 w-14 shrink-0 rounded-lg border border-line object-cover" /> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-soft text-[10px] text-muted">No image</span>}<div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><span className="truncate font-semibold">{review.author}</span><span className="inline-flex shrink-0 items-center gap-1 text-sm text-gold-ink"><Star size={14} className="fill-accent text-accent" aria-hidden="true" />{review.rating}</span></div><p className="mt-1 line-clamp-1 text-xs text-muted">{text(product.name)}</p><span className="mt-2 inline-flex rounded-full bg-trust px-2 py-0.5 text-[10px] font-medium text-primary">{t('verifiedPurchase')}</span></div></div><p className="mt-3 text-sm leading-6 text-muted">{review.language ? review.text[review.language] : text(review.text)}</p><p className="mt-2 text-xs text-muted">{date(review.date)}</p></Panel>)}</div> : <EmptyState title={t('noReviews')} body="Verified buyer reviews for this shop will appear here." /> : null}
        {vendorTab === 'policies' ? returnPolicies.length ? <div className="space-y-3">{returnPolicies.map(({ product, grade }) => <Panel key={`${product.id}-${grade.id}`}><p className="font-semibold">{text(product.name)} · {grade.name}</p><p className="mt-2 text-sm leading-6 text-muted">{text(grade.returnConditions)}</p></Panel>)}</div> : <Panel><h2 className="font-semibold">Shop policies</h2><p className="mt-2 text-sm leading-6 text-muted">Return terms are shown on product listings when the seller provides them. No shop-wide return policy has been published.</p></Panel> : null}
      </section>
    </div>
  )
}

export function CartPage() {
  const { cart, products, removeFromCart, setCartQuantity, vendors, vendorProfiles, deliveryKes } = useApp()
  const t = useT()
  const text = useLocaleText()
  const lines = cart.map((line) => {
    const product = products.find((item) => item.id === line.productId)
    return { ...line, product, grade: product?.qualityGrades?.find((grade) => grade.id === line.gradeId) }
  }).filter((line) => line.product)
  const vendor = lines[0]?.product ? vendorProfiles[lines[0].product.vendorId] : undefined
  const subtotal = lines.reduce((sum, line) => sum + (line.gradeId && !line.grade ? 0 : (line.grade?.priceKes ?? line.product?.priceKes ?? 0) * line.quantity), 0)
  const unavailableGrade = lines.some((line) => Boolean(line.gradeId && !line.grade))
  if (!lines.length) return <EmptyState title={t('cartEmpty')} body={t('cartEmptyBody')} action={<Link to="/explore" className="inline-flex min-h-11 items-center text-primary underline">{t('browse')}</Link>} illustration={<DoodleEmptyCart className="text-primary mx-auto mb-3" />} />
  return (
    <div>
      <PageTitle title={t('cart')} description={vendor ? `Order from ${vendor.name}` : undefined} />
      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-3">
          {lines.map(({ product, grade, gradeId, quantity }) => product ? (
            <Panel key={`${product.id}:${gradeId ?? 'base'}`} className="flex gap-3 p-3 sm:gap-4 sm:p-4">
              <Link to={`/products/${product.id}`} className="w-24 shrink-0 overflow-hidden rounded-control sm:w-28"><ProductImage src={product.image} alt={text(product.name)} /></Link>
              <div className="min-w-0 flex-1">
                <Link to={`/products/${product.id}`} className="font-semibold hover:underline">{text(product.name)}</Link>
                <p className="mt-1 text-xs text-muted">{vendor?.name}</p>
                <p className="mt-2 font-display font-semibold tabular-nums">{gradeId && !grade ? 'Unavailable' : formatKes(grade?.priceKes ?? product.priceKes)}</p>
                {grade ? <p className="mt-1 text-xs text-muted">Grade: {grade.name} · MOQ {grade.minimumOrderQuantity}</p> : null}
                {gradeId && !grade ? <p role="alert" className="mt-1 text-xs text-alert-ink">This grade is no longer available. Remove it and choose another grade.</p> : null}
                <div className="mt-3 flex items-center gap-2">
                  <button type="button" aria-label="Decrease quantity" disabled={Boolean(gradeId && !grade) || quantity <= (grade?.minimumOrderQuantity ?? 1)} onClick={() => setCartQuantity(product.id, quantity - 1, gradeId)} className="grid h-10 w-10 place-items-center rounded-control border border-line disabled:opacity-40"><Minus size={16} /></button>
                  <span className="min-w-8 text-center tabular-nums">{quantity}</span>
                  <button type="button" aria-label="Increase quantity" disabled={Boolean(gradeId && !grade) || quantity >= (grade ? Math.min(grade.stock, 100) : product.stock)} onClick={() => setCartQuantity(product.id, quantity + 1, gradeId)} className="grid h-10 w-10 place-items-center rounded-control border border-line disabled:opacity-40"><Plus size={16} /></button>
                  <button type="button" onClick={() => removeFromCart(product.id, gradeId)} className="ml-auto inline-flex min-h-10 items-center gap-1 px-2 text-sm text-alert-ink"><Trash2 size={15} />{t('removed')}</button>
                </div>
              </div>
            </Panel>
          ) : null)}
        </div>
        <Panel className="h-fit">
          <h2 className="font-display text-lg font-bold">{t('orderSummary')}</h2>
          <div className="mt-4 flex justify-between text-sm"><span>{t('subtotal')}</span><span className="tabular-nums">{formatKes(subtotal)}</span></div>
          <div className="mt-3 flex justify-between text-sm"><span>{t('delivery')}</span><span className="tabular-nums">{formatKes(deliveryKes)}</span></div>
          <div className="mt-4 flex justify-between border-t border-line pt-4 font-semibold"><span>{t('total')}</span><span className="tabular-nums">{formatKes(subtotal + deliveryKes)}</span></div>
          <p className="mt-4 rounded-control bg-soft p-3 text-sm leading-6">{t('orderPaymentUnavailableBody')}</p>
          {unavailableGrade ? <p className="mt-3 text-sm text-alert-ink">Remove unavailable grades before checkout.</p> : vendor && vendors[vendor.id]?.status !== 'verified' ? <p className="mt-3 text-sm text-alert-ink">{t('checkoutClosed')}</p> : <Link to="/checkout" className="mt-4 block"><Button className="w-full">{t('checkout')}</Button></Link>}
        </Panel>
      </div>
    </div>
  )
}

export function CheckoutPage() {
  const { address: savedAddress, cart, placeOrder, updateAddress, products, deliveryKes } = useApp()
  const t = useT()
  const navigate = useNavigate()
  const idempotencyKey = useRef<string | null>(null)
  const [address, setAddress] = useState(savedAddress)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [paymentOrder, setPaymentOrder] = useState<{ id: string; amount: number } | null>(null)
  const lines = cart.filter((line) => products.some((product) => product.id === line.productId))
  const subtotal = lines.reduce((sum, line) => {
    const product = products.find((item) => item.id === line.productId)
    const grade = product?.qualityGrades?.find((item) => item.id === line.gradeId)
    return sum + (line.gradeId && !grade ? 0 : (grade?.priceKes ?? product?.priceKes ?? 0) * line.quantity)
  }, 0)
  const unavailableGrade = lines.some((line) => {
    const product = products.find((item) => item.id === line.productId)
    return Boolean(line.gradeId && !product?.qualityGrades?.some((grade) => grade.id === line.gradeId && grade.stock > 0))
  })

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (!address.name.trim()) return setError(t('nameInvalid'))
    if (!address.line.trim()) return setError(t('streetInvalid'))
    if (!address.area.trim() || !address.city.trim()) return setError(t('addressRequired'))
    if (!isKePhone(address.phone)) return setError(t('phoneInvalid'))
    if (!lines.length) return setError(t('cartEmpty'))
    if (unavailableGrade) return setError('A selected quality grade is no longer available. Remove it and choose a current grade.')
    setBusy(true)
    try {
      idempotencyKey.current ??= crypto.randomUUID()
      updateAddress(address)
      const { orderId } = await placeOrder(lines, address, idempotencyKey.current)
      idempotencyKey.current = null
      setPaymentOrder({ id: orderId, amount: subtotal + deliveryKes })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Order could not be created.')
    } finally {
      setBusy(false)
    }
  }

  if (!lines.length) return <EmptyState title={t('cartEmpty')} body={t('cartEmptyBody')} action={<Link to="/explore" className="text-primary underline">{t('browse')}</Link>} illustration={<DoodleEmptyCart className="text-primary mx-auto mb-3" />} />

  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title={t('checkout')} description={t('orderPaymentUnavailableBody')} />
      <div className="grid gap-5 md:grid-cols-[1fr_19rem]">
        <form onSubmit={submit} className="space-y-4">
          <Panel>
            <h2 className="font-display text-lg font-bold">{t('deliveryAddress')}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <TextField id="recipient" label={t('fullName')} value={address.name} onChange={(event) => setAddress({ ...address, name: event.target.value })} required />
              <TextField id="delivery-phone" label={t('phone')} type="tel" inputMode="tel" value={address.phone} onChange={(event) => setAddress({ ...address, phone: event.target.value })} required />
              <TextField id="area" label={t('area')} value={address.area} onChange={(event) => setAddress({ ...address, area: event.target.value })} required />
              <TextField id="street-address" label={t('street')} value={address.line} onChange={(event) => setAddress({ ...address, line: event.target.value })} required />
              <TextField id="city" label={t('city')} value={address.city} onChange={(event) => setAddress({ ...address, city: event.target.value })} required />
            </div>
          </Panel>
          {error ? <Banner tone="alert">{error}</Banner> : null}
          {unavailableGrade ? <Banner tone="alert">A selected grade is unavailable. Return to the cart and remove it.</Banner> : null}
          <Button type="submit" className="w-full" disabled={busy || unavailableGrade}>{busy ? t('pleaseWait') : `${t('placeOrder')} · ${formatKes(subtotal + deliveryKes)}`}</Button>
        </form>
        <div className="space-y-4">
          <Panel>
            <h2 className="font-display text-lg font-bold">{t('orderSummary')}</h2>
            {lines.map((line) => {
              const product = products.find((item) => item.id === line.productId)
              const grade = product?.qualityGrades?.find((item) => item.id === line.gradeId)
              const unitKes = grade?.priceKes ?? product?.priceKes
              return product && line.gradeId && !grade ? <div key={`${line.productId}:${line.gradeId}`} className="mt-3 flex justify-between gap-3 text-sm text-alert-ink"><span>{line.quantity} × {product.name.en} · unavailable grade</span><span>Unavailable</span></div>
                : product && unitKes !== undefined ? <div key={`${line.productId}:${line.gradeId ?? 'base'}`} className="mt-3 flex justify-between gap-3 text-sm"><span>{line.quantity} × {product.name.en}{grade ? ` · ${grade.name}` : ''}</span><span className="shrink-0 tabular-nums">{formatKes(unitKes * line.quantity)}</span></div> : null
            })}
            <div className="mt-4 flex justify-between border-t border-line pt-3 text-sm"><span>{t('delivery')}</span><span>{formatKes(deliveryKes)}</span></div>
            <div className="mt-3 flex justify-between font-semibold"><span>{t('total')}</span><span className="tabular-nums">{formatKes(subtotal + deliveryKes)}</span></div>
          </Panel>
          <p className="rounded-control bg-soft p-3 text-sm leading-6">{t('orderPaymentUnavailable')}</p>
        </div>
      </div>
      {paymentOrder ? (
        <MPesaCheckoutSheet
          orderId={paymentOrder.id}
          amountKes={paymentOrder.amount}
          phone={address.phone}
          onClose={() => {
            setPaymentOrder(null)
            navigate(`/orders/${paymentOrder.id}`)
          }}
        />
      ) : null}
    </div>
  )
}

export function OrdersPage() {
  const { orders, products, vendorProfiles, ordersLoading, ordersError, refreshOrders, savedProductIds } = useApp()
  const t = useT()
  const date = useDateFormatter()
  const [filter, setFilter] = useState('all')
  const filtered = orders.filter((order) => {
    if (filter === 'active') return order.status === 'pending_payment'
    if (filter === 'cancelled') return order.status === 'cancelled'
    return true
  })
  return (
    <div>
      <PageTitle title={t('yourOrders')} description={t('ordersFromDatabase')} action={<Link to="/disputes" className="inline-flex min-h-11 items-center rounded-full border border-line bg-[var(--glass-control)] px-4 text-sm font-semibold text-primary">Resolution centre</Link>} />
      <div className="mb-5 grid grid-cols-2 gap-2 xl:grid-cols-4"><Panel className="p-3"><p className="text-xs text-muted">{t('activeOrders')}</p><p className="mt-1 font-display text-xl font-bold tabular-nums">{orders.filter((order) => !['released', 'refunded', 'cancelled'].includes(order.status)).length}</p></Panel><Panel className="p-3"><p className="text-xs text-muted">Protected value</p><p className="mt-1 break-words font-display text-sm font-bold tabular-nums sm:text-xl">{formatKes(orders.filter((order) => ['funds_held', 'payment_confirmed', 'preparing', 'out_for_delivery', 'delivered'].includes(order.status)).reduce((sum, order) => sum + order.amountKes, 0))}</p></Panel><Panel className="p-3"><p className="text-xs text-muted">{t('openDisputes')}</p><p className="mt-1 font-display text-xl font-bold tabular-nums">{orders.filter((order) => order.status === 'disputed').length}</p></Panel><Panel className="p-3"><p className="text-xs text-muted">Saved items</p><p className="mt-1 font-display text-xl font-bold tabular-nums">{savedProductIds.length}</p></Panel></div>
      {ordersError ? (
        <div className="mb-4">
          <RetryBanner
            title={t('ordersUnavailable')}
            message={formatUserFacingError(ordersError, t)}
            retryLabel={t('retry')}
            loadingLabel={t('retrying')}
            loading={ordersLoading}
            onRetry={() => void refreshOrders()}
          />
        </div>
      ) : null}
      <div className="scroll-row mb-4 flex gap-2 overflow-x-auto">{['all', 'active', 'cancelled'].map((value) => <Chip key={value} selected={filter === value} onClick={() => setFilter(value)}>{value === 'all' ? t('filterAll') : value === 'active' ? t('activeOrders') : t('cancelledOrders')}</Chip>)}</div>
      {ordersLoading && !orders.length ? <div role="status" aria-label="Loading orders" className="space-y-3">{Array.from({ length: 3 }, (_, index) => <div key={index} className="glass-skeleton-card flex items-center gap-3 p-4"><Skeleton className="h-16 w-16 rounded-control" /><div className="flex-1 space-y-3"><Skeleton className="h-5 w-1/2 rounded" /><Skeleton className="h-4 w-1/3 rounded" /></div></div>)}</div> : ordersError && !orders.length ? null : filtered.length ? <div className="space-y-3">{filtered.map((order) => {
        const product = products.find((item) => item.id === order.lines[0]?.productId)
        const vendor = product ? vendorProfiles[product.vendorId] : undefined
        return (
          <Link key={order.id} to={`/orders/${order.id}`} className="glass-panel flex items-center gap-3 rounded-card border border-line bg-surface p-3 shadow-card hover:border-primary/40 sm:gap-4 sm:p-4">
            {product ? <div className="w-16 shrink-0 overflow-hidden rounded-control"><ProductImage src={product.image} alt="" /></div> : null}
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{order.id}</span><OrderStatus status={order.status} /></div><p className="mt-1 truncate text-sm text-muted">{vendor?.name ?? t('vendor')} · {date(order.createdAt)}</p><p className="mt-1 font-display font-semibold tabular-nums">{formatKes(order.amountKes)}</p>{['pending_payment', 'payment_confirmed', 'preparing', 'out_for_delivery', 'delivered'].includes(order.status) ? <div className="mt-3"><OrderParcelTracker status={order.status} /></div> : null}</div>
            <ArrowRight size={18} className="shrink-0 text-primary" aria-hidden="true" />
          </Link>
        )
      })}</div> : <EmptyState title={t('ordersEmpty')} body={t('ordersEmptyBody')} action={<Link to="/explore" className="text-primary underline">{t('browse')}</Link>} illustration={<DoodleDelivery className="text-primary mx-auto mb-3" />} />}
    </div>
  )
}

export function DisputesPage() {
  const { orders, products, vendorProfiles } = useApp()
  const t = useT()
  const cases = orders.filter((order) => order.status === 'disputed')
  const eligible = orders.filter((order) => order.status === 'delivered')
  return <div>
    <PageTitle title="DukaSure Resolution Centre" description="Track an open case or start a guided claim from an eligible delivered order." />
    <Panel className="mb-5 border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)]">
      <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 shrink-0 text-gold-ink" size={20} /><div><h2 className="font-semibold text-gold-ink">Your payment stays protected</h2><p className="mt-1 text-sm leading-6 text-gold-ink">Choose an order below to report a missing, damaged, incorrect, or unsatisfactory item. Add details and evidence, then select a replacement or M-PESA refund as your preferred resolution.</p></div></div>
    </Panel>
    {cases.length ? <section className="mb-7"><h2 className="mb-3 font-display text-lg font-bold">Open cases</h2><div className="space-y-3">{cases.map((order) => {
      const product = products.find((item) => item.id === order.lines[0]?.productId)
      const vendor = product ? vendorProfiles[product.vendorId] : undefined
      return <Link key={order.id} to={`/orders/${order.id}`} className="glass-panel flex items-center gap-3 rounded-card border border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)] p-3 sm:p-4">
        {product ? <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl"><ProductImage src={product.image} alt="" /></div> : null}
        <span className="min-w-0 flex-1"><strong className="block truncate">{product ? product.name.en : order.id}</strong><span className="text-sm text-muted">{vendor?.name ?? t('vendor')} · {order.id}</span><span className="mt-1 block text-xs font-medium text-gold-ink">DukaSure review · payment protected</span></span><ArrowRight className="shrink-0 text-primary" size={18} />
      </Link>
    })}</div></section> : <Panel className="mb-7"><p className="font-semibold">No open cases</p><p className="mt-1 text-sm text-muted">If an order needs attention, open it from your order history to see the available next steps.</p></Panel>}
    <section><h2 className="mb-3 font-display text-lg font-bold">Eligible orders</h2>{eligible.length ? <div className="grid gap-3 sm:grid-cols-2">{eligible.map((order) => {
      const product = products.find((item) => item.id === order.lines[0]?.productId)
      return <Link key={order.id} to={`/orders/${order.id}`} className="glass-panel flex items-center gap-3 rounded-card border border-line bg-surface p-3 sm:p-4">
        {product ? <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl"><ProductImage src={product.image} alt="" /></div> : null}<span className="min-w-0 flex-1"><strong className="block truncate">{product ? product.name.en : order.id}</strong><span className="text-xs text-muted">{order.id} · Delivered</span><span className="mt-2 block text-sm font-semibold text-primary">Review order options <ArrowRight className="ml-1 inline" size={14} /></span></span>
      </Link>
    })}</div> : <Panel><p className="text-sm text-muted">You can start a claim from an order after it has been delivered. Check your <Link to="/orders" className="font-semibold text-primary underline">order history</Link> for updates.</p></Panel>}</section>
  </div>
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
  const { orders, products, vendorProfiles, cancelOrder, ordersLoading, ordersError, refreshOrders } = useApp()
  const { role, user } = useAuth()
  const t = useT()
  const date = useDateFormatter()
  const text = useLocaleText()
  const [error, setError] = useState<UserFacingError | null>(null)
  const [busy, setBusy] = useState(false)
  const [disputeStep, setDisputeStep] = useState(0)
  const [disputeReason, setDisputeReason] = useState('')
  const [disputeDetails, setDisputeDetails] = useState('')
  const [disputeEvidence, setDisputeEvidence] = useState('')
  const [disputeResolution, setDisputeResolution] = useState<'replacement' | 'refund'>('refund')
  const [disputeBusy, setDisputeBusy] = useState(false)
  const [disputeError, setDisputeError] = useState('')
  const [disputeMessage, setDisputeMessage] = useState('')
  const order = orders.find((item) => item.id === orderId)
  if (!order) {
    if (ordersLoading) return <p role="status" className="py-8 text-center text-sm text-muted">{t('pleaseWait')}</p>
    if (ordersError) {
      return (
        <div className="space-y-4">
          <RetryBanner
            title={t('ordersUnavailable')}
            message={formatUserFacingError(ordersError, t)}
            retryLabel={t('retry')}
            loadingLabel={t('retrying')}
            loading={ordersLoading}
            onRetry={() => void refreshOrders()}
          />
          <Link to="/orders" className="text-primary underline">{t('orders')}</Link>
        </div>
      )
    }
    return (
      <div className="space-y-4">
        <EmptyState title="Order not found" body={t('ordersFromDatabase')} action={<Link to="/orders" className="text-primary underline">{t('orders')}</Link>} illustration={<DoodleDelivery className="text-primary mx-auto mb-3" />} />
      </div>
    )
  }
  const currentOrder = order
  const firstProduct = products.find((item) => item.id === currentOrder.lines[0]?.productId)
  const vendor = firstProduct ? vendorProfiles[firstProduct.vendorId] : undefined

  async function cancel() {
    setError(null)
    setBusy(true)
    try {
      await cancelOrder(currentOrder.id)
    } catch (reason) {
      setError(toUserFacingError(reason, 'cancelOrderFailed'))
    } finally {
      setBusy(false)
    }
  }

  async function submitDispute() {
    if (!user || !disputeReason || disputeDetails.trim().length < 10) return
    setDisputeBusy(true)
    setDisputeError('')
    try {
      const { apiRequest } = await import('@/lib/api')
      await apiRequest(`/disputes/orders/${currentOrder.id}`, {
        method: 'POST',
        body: JSON.stringify({
          reason: disputeReason,
          description: `${disputeDetails.trim()}\n\nPreferred resolution: ${disputeResolution === 'refund' ? 'M-PESA refund' : 'Replacement'}`,
          evidence: disputeEvidence.trim() ? [disputeEvidence.trim()] : [],
        }),
      }, user)
      setDisputeMessage('Your dispute was submitted. The payment is protected while the case is reviewed.')
      setDisputeStep(0)
      await refreshOrders()
    } catch (reason) {
      setDisputeError(reason instanceof Error ? reason.message : 'Could not submit the dispute. Please try again.')
    } finally {
      setDisputeBusy(false)
    }
  }

  const canDispute = role === 'buyer' && ['funds_held', 'payment_confirmed', 'preparing', 'out_for_delivery', 'delivered'].includes(currentOrder.status)

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/orders" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-primary"><ArrowLeft size={16} />{t('orders')}</Link>
      <PageTitle title={t('order', { id: order.id })} description={vendor ? `From ${vendor.name} · ${date(order.createdAt)}` : date(order.createdAt)} />
      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          <Panel>
            <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-lg font-bold">{t('orders')}</h2><p className="mt-1 text-sm text-muted">{order.lines.reduce((sum, line) => sum + line.quantity, 0)} item(s)</p></div><OrderStatus status={order.status} /></div>
            {['pending_payment', 'payment_confirmed', 'preparing', 'out_for_delivery', 'delivered'].includes(order.status) ? (
              <div className="mt-5"><OrderParcelTracker status={order.status} /></div>
            ) : null}
            {order.status === 'pending_payment' ? <div className="mt-4"><Banner tone="alert" title={t('orderPaymentUnavailable')}>{t('orderPaymentUnavailableBody')}</Banner></div> : null}
            {order.status === 'cancelled' ? <div className="mt-4"><Banner>{t('orderCancelled')}</Banner></div> : null}
            {order.status === 'disputed' ? <div className="mt-4 rounded-card border border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)] p-4 text-sm text-gold-ink"><p className="font-semibold">Dispute submitted · funds protected</p><p className="mt-1">DukaSure review is the next step. The order remains on hold while the case is reviewed.</p></div> : null}
          </Panel>
          <Panel>
            <h2 className="font-display text-lg font-bold">{t('deliveryAddress')}</h2>
            <p className="mt-3 text-sm font-medium">{order.address.name}</p>
            <p className="mt-1 text-sm text-muted">{order.address.line}, {order.address.area}, {order.address.city}</p>
            <p className="mt-1 text-sm text-muted">{formatPhone(order.address.phone)}</p>
          </Panel>
          {order.status === 'pending_payment' ? <Button variant="secondary" disabled={busy} onClick={cancel}>{busy ? t('pleaseWait') : t('cancelOrder')}</Button> : null}
          {canDispute ? <Button variant="secondary" onClick={() => { setDisputeStep(1); setDisputeError('') }}>Report a problem</Button> : null}
          {disputeMessage ? <Banner>{disputeMessage}</Banner> : null}
          {error ? <Banner tone="alert">{formatUserFacingError(error, t)}</Banner> : null}
        </div>
        <aside className="space-y-4">
          <Panel>
            <h2 className="font-display text-lg font-bold">{t('orderSummary')}</h2>
            {order.lines.map((line) => {
              const product = products.find((item) => item.id === line.productId)
              return <div key={`${line.productId}:${line.gradeId ?? 'base'}`} className="mt-3 flex justify-between gap-3 text-sm"><span>{product ? text(product.name) : line.productId}{line.gradeName ? ` · ${line.gradeName}` : ''} × {line.quantity}</span><span className="shrink-0 tabular-nums">{formatKes(line.unitKes * line.quantity)}</span></div>
            })}
            <div className="mt-4 flex justify-between border-t border-line pt-3 text-sm"><span>{t('delivery')}</span><span>{formatKes(order.deliveryKes)}</span></div>
            <div className="mt-3 flex justify-between font-semibold"><span>{t('total')}</span><span className="tabular-nums">{formatKes(order.amountKes)}</span></div>
          </Panel>
        </aside>
      </div>
      {disputeStep ? <Dialog title={`Report a problem · Step ${disputeStep} of 3`} onClose={() => { if (!disputeBusy) setDisputeStep(0) }}>
        <div className="mb-4 grid grid-cols-3 gap-1.5" aria-hidden="true">{[1, 2, 3].map((step) => <span key={step} className={`h-1.5 rounded-full ${step <= disputeStep ? 'bg-brand' : 'bg-line'}`} />)}</div>
        {disputeStep === 1 ? <div><p className="font-semibold">Confirm the order and item</p><div className="mt-3 flex items-center gap-3 rounded-control border border-line bg-[var(--glass-control)] p-3">{firstProduct ? <img src={firstProduct.image} alt="" className="h-16 w-16 rounded-control object-cover" /> : null}<div className="min-w-0"><p className="font-medium">{order.id}</p><p className="truncate text-sm text-muted">{currentOrder.lines.map((line) => `${products.find((item) => item.id === line.productId)?.name.en ?? line.productId} × ${line.quantity}`).join(', ')}</p></div></div><div className="mt-4 flex justify-end"><Button onClick={() => setDisputeStep(2)}>Continue</Button></div></div> : null}
        {disputeStep === 2 ? <div><p className="font-semibold">What went wrong?</p><div className="mt-3 grid gap-2">{['Item not received', 'Damaged', 'Wrong item', 'Quality issue'].map((reason) => <button key={reason} type="button" aria-pressed={disputeReason === reason} onClick={() => setDisputeReason(reason)} className={`rounded-control border px-3 py-2 text-left text-sm ${disputeReason === reason ? 'border-primary bg-trust text-primary' : 'border-line bg-surface'}`}>{reason}</button>)}</div><label className="mt-3 block text-sm font-medium">Explain the issue<textarea rows={3} value={disputeDetails} onChange={(event) => setDisputeDetails(event.target.value)} maxLength={2000} className="mt-1 w-full rounded-control border border-line bg-surface p-3 font-normal" placeholder="Share the details that will help us review the case." /></label><label className="mt-3 block text-sm font-medium">Evidence link (optional)<input type="url" value={disputeEvidence} onChange={(event) => setDisputeEvidence(event.target.value)} className="mt-1 w-full rounded-control border border-line bg-surface px-3 font-normal" placeholder="https://…" /></label><div className="mt-4 flex justify-between"><Button variant="secondary" onClick={() => setDisputeStep(1)}>Back</Button><Button disabled={!disputeReason || disputeDetails.trim().length < 10} onClick={() => setDisputeStep(3)}>Continue</Button></div></div> : null}
        {disputeStep === 3 ? <div><p className="font-semibold">Choose a preferred resolution</p><div className="mt-3 grid grid-cols-2 gap-2">{([['replacement', 'Replacement'], ['refund', 'M-PESA refund']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={disputeResolution === value} onClick={() => setDisputeResolution(value)} className={`rounded-control border px-3 py-3 text-sm font-medium ${disputeResolution === value ? 'border-primary bg-trust text-primary' : 'border-line bg-surface'}`}>{label}</button>)}</div><p className="mt-3 rounded-control bg-soft p-3 text-xs leading-5">This is your preference for the review. A resolution is not guaranteed until DukaSure completes its review.</p>{disputeError ? <p role="alert" className="mt-3 text-sm text-alert-ink">{disputeError}</p> : null}<div className="mt-4 flex justify-between"><Button variant="secondary" disabled={disputeBusy} onClick={() => setDisputeStep(2)}>Back</Button><Button disabled={disputeBusy} onClick={() => void submitDispute()}>{disputeBusy ? t('pleaseWait') : 'Submit dispute'}</Button></div></div> : null}
      </Dialog> : null}
    </div>
  )
}

export function ProfilePage() {
  const { locale, setLocale, address, orders, savedProductIds } = useApp()
  const { user, role, setRole, signOutUser } = useAuth()
  const t = useT()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState(user?.displayName || '')
  const [saving, setSaving] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function saveProfile() {
    setError('')
    setMessage('')
    setSaving(true)
    try {
      const { apiRequest } = await import('@/lib/api')
      await apiRequest('/users/me', { method: 'PATCH', body: JSON.stringify({ displayName: displayName.trim() }) }, user)
      setMessage('Profile updated.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Update failed')
    } finally {
      setSaving(false)
    }
  }

  async function switchRole(next: 'buyer' | 'vendor') {
    setError('')
    setMessage('')
    setSaving(true)
    try {
      await setRole(next)
      setMessage(`Switched to ${next}.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Switch failed')
    } finally {
      setSaving(false)
    }
  }

  async function signOut() {
    setError('')
    setSigningOut(true)
    try {
      await signOutUser()
      navigate('/', { replace: true })
    } catch {
      setError(t('signOutFailed'))
    } finally {
      setSigningOut(false)
    }
  }
  const activeOrders = orders.filter((order) => !['released', 'refunded', 'cancelled'].includes(order.status)).length
  const openDisputes = orders.filter((order) => order.status === 'disputed').length
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={t('profile')} description="Your personal details and marketplace preferences." />
      <Panel className="mb-4"><div className="flex flex-wrap items-center gap-4"><div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-trust text-primary"><UserRound size={26} aria-hidden="true" /></div><div className="min-w-0 flex-1"><h2 className="font-display text-xl font-bold">{user?.displayName || t('account')}</h2><p className="mt-1 truncate text-sm text-muted">{user?.email}</p></div>{user?.emailVerified ? <span className="inline-flex items-center gap-1 rounded-full bg-trust px-3 py-1 text-xs font-semibold text-primary"><ShieldCheck size={14} aria-hidden="true" />Email verified</span> : null}</div><div className="mt-4 grid gap-2 border-t border-line pt-4 text-sm sm:grid-cols-2"><p className="flex items-center gap-2 text-muted"><MapPin size={16} className="shrink-0 text-primary" aria-hidden="true" />{address.area || address.city ? [address.area, address.city].filter(Boolean).join(', ') : 'No delivery location saved'}</p><p className="flex items-center gap-2 text-muted"><span className="font-semibold text-ink">M-PESA</span>{address.phone || 'No number saved'}</p></div></Panel>
      <div className="mb-4 grid grid-cols-2 gap-2 xl:grid-cols-4"><Panel className="p-3 text-center"><p className="text-xs text-muted">{t('activeOrders')}</p><p className="mt-1 font-display text-xl font-bold tabular-nums">{activeOrders}</p></Panel><Panel className="p-3 text-center"><p className="text-xs text-muted">Protected value</p><p className="mt-1 break-words font-display text-sm font-bold tabular-nums sm:text-xl">{formatKes(orders.filter((order) => ['funds_held', 'payment_confirmed', 'preparing', 'out_for_delivery', 'delivered'].includes(order.status)).reduce((sum, order) => sum + order.amountKes, 0))}</p></Panel><Panel className="p-3 text-center"><p className="text-xs text-muted">{t('openDisputes')}</p><p className="mt-1 font-display text-xl font-bold tabular-nums">{openDisputes}</p></Panel><Panel className="p-3 text-center"><p className="text-xs text-muted">Saved items</p><p className="mt-1 font-display text-xl font-bold tabular-nums">{savedProductIds.length}</p></Panel></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Panel>
          <h2 className="font-display text-lg font-bold">{t('account')}</h2>
          <div className="mt-3 space-y-3">
            <div>
              <label className="text-sm font-medium" htmlFor="profile-name">Display name</label>
              <input id="profile-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2 text-sm" />
            </div>
            <p className="text-sm text-muted">{user?.email}</p>
            <p className="text-sm text-muted">Role: <strong className="text-ink">{role ?? 'buyer'}</strong></p>
            <Button className="w-full" disabled={saving} onClick={saveProfile}>{saving ? 'Saving...' : 'Save profile'}</Button>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" disabled={saving || role === 'buyer'} onClick={() => switchRole('buyer')}>Buyer</Button>
              <Button variant="secondary" className="flex-1" disabled={saving || role === 'vendor'} onClick={() => switchRole('vendor')}>Seller</Button>
            </div>
          </div>
          {message ? <p className="mt-2 text-sm text-primary">{message}</p> : null}
          {error ? <p role="alert" className="mt-2 text-sm text-alert-ink">{error}</p> : null}
        </Panel>
        <Panel><h2 className="font-display text-lg font-bold">{t('language')}</h2><select aria-label={t('language')} value={locale} onChange={(event) => setLocale(event.target.value as Locale)} className="mt-3 h-12 w-full rounded-control border border-line bg-input px-3 text-sm">{localeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></Panel>
        {role === 'vendor' ? (
          <Panel>
            <h2 className="font-display text-lg font-bold">Vendor tools</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Manage listings, orders, earnings, and verification.</p>
            <Link to="/vendor" className="tactile-btn mt-4 flex h-[52px] items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-semibold text-on-brand">
              Open vendor dashboard
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Panel>
        ) : null}
        <Panel><h2 className="font-display text-lg font-bold">{t('orderPaymentUnavailable')}</h2><p className="mt-2 text-sm leading-6 text-muted">{t('orderPaymentUnavailableBody')}</p></Panel>
        <Panel><h2 className="font-display text-lg font-bold">{t('orders')}</h2><Link to="/orders" className="mt-3 inline-flex min-h-11 items-center text-sm text-primary underline">View order history</Link></Panel>
      </div>
      <Panel className="mt-4"><h2 className="font-display text-lg font-bold">Security &amp; account</h2><p className="mt-2 text-sm text-muted">Manage your sign-in session and account access.</p><button type="button" disabled={signingOut} onClick={signOut} className="mt-3 inline-flex min-h-11 items-center rounded-control border border-alert-ink/20 px-4 text-sm font-semibold text-alert-ink hover:bg-alert disabled:opacity-50">{signingOut ? t('pleaseWait') : t('signOut')}</button>{error ? <p role="alert" className="mt-2 text-sm text-alert-ink">{error}</p> : null}</Panel>
    </div>
  )
}

export function SignInPage({ returnTo = '/' }: { returnTo?: string }) {
  const { configured, createAccount, initializationFailed, loading, resetPassword, role, setRole, signInWithEmail, signInWithGoogle, signOutUser, user } = useAuth()
  const t = useT()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'signIn' | 'register'>('signIn')
  const [selectedRole, setSelectedRole] = useState<'buyer' | 'vendor'>('buyer')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  function closeDialog() {
    navigate('/', { replace: true })
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        navigate('/', { replace: true })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate])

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
      if (mode === 'register') {
        await createAccount(name, email, password)
        await setRole(selectedRole)
      } else {
        await signInWithEmail(email, password)
      }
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
      <section role="dialog" aria-modal="true" aria-labelledby="sign-in-title" className="glass-panel my-auto w-full max-w-lg rounded-card border border-line bg-surface p-5 shadow-card sm:p-6">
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
              <p className="text-sm text-muted">Role: <strong className="text-ink">{role ?? 'buyer'}</strong></p>
              <div className="flex gap-2">
                <Button variant="secondary" className="flex-1" disabled={busy || role === 'buyer'} onClick={() => setRole('buyer')}>Buyer</Button>
                <Button variant="secondary" className="flex-1" disabled={busy || role === 'vendor'} onClick={() => setRole('vendor')}>Seller</Button>
              </div>
              {role === 'vendor' ? (
                <Button className="w-full" onClick={() => navigate('/vendor', { replace: true })}>
                  Open vendor dashboard
                </Button>
              ) : null}
              <Button className="w-full" disabled={busy || loading} onClick={() => navigate(returnTo, { replace: true })}>{t('continue')}</Button>
              <Button variant="secondary" className="w-full" disabled={busy} onClick={signOut}>{busy ? t('pleaseWait') : t('signOut')}</Button>
            </div>
          ) : (
          <>
            <Button variant="secondary" className="w-full" disabled={!configured || loading || busy} onClick={googleSignIn}>{t('continueWithGoogle')}</Button>
            <div className="my-4 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />{t('orContinueWithEmail')}<span className="h-px flex-1 bg-line" /></div>
            <div className="mb-4 flex gap-2">
              <button type="button" onClick={() => setSelectedRole('buyer')} className={`flex-1 rounded-control border px-3 py-2 text-sm font-medium ${selectedRole === 'buyer' ? 'border-brand bg-brand text-on-brand' : 'border-line text-ink'}`}>Buyer</button>
              <button type="button" onClick={() => setSelectedRole('vendor')} className={`flex-1 rounded-control border px-3 py-2 text-sm font-medium ${selectedRole === 'vendor' ? 'border-brand bg-brand text-on-brand' : 'border-line text-ink'}`}>Seller</button>
            </div>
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
