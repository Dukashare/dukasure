import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CircleDollarSign, PackageCheck, Plus, Store, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Banner, EmptyState, Skeleton } from '@/components/ui/Feedback'
import { type CategoryId } from '@/data/catalog'
import { formatKes } from '@/lib/format'
import { apiRequest } from '@/lib/api'
import { useT } from '@/store/AppState'
import { useAuth } from '@/store/AuthState'
import { PageTitle, Panel, StatePill, StatCard } from '@/app/shared'
import { DoodlePackage, DoodleDelivery } from '@/components/doodles'

// Real backend vendor data hook.
function useVendorApi() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<any>(null)
  const [products, setProducts] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [earnings, setEarnings] = useState<{ heldKes: number; releasedKes: number; refundedKes: number } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [profileMissing, setProfileMissing] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!user) { setLoading(false); return }
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      setProfileMissing(false)
      try {
        const profileRes = await apiRequest<{ vendor: any | null }>('/vendors/me', {}, user)
        if (cancelled) return
        if (!profileRes.vendor) {
          setProfile(null)
          setProfileMissing(true)
          setProducts([])
          setOrders([])
          setEarnings(null)
          return
        }
        const [productsRes, ordersRes, earningsRes] = await Promise.all([
          apiRequest<{ products: any[] }>('/vendors/products', {}, user),
          apiRequest<{ orders: any[] }>('/vendors/orders', {}, user),
          apiRequest<{ heldKes: number; releasedKes: number; refundedKes: number }>('/vendors/earnings', {}, user),
        ])
        if (cancelled) return
        setProfile(profileRes.vendor)
        setProducts(productsRes.products)
        setOrders(ordersRes.orders)
        setEarnings(earningsRes)
      } catch (reason) {
        if (cancelled) return
        setError(reason instanceof Error ? reason.message : 'Failed to load vendor data')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [reloadKey, user])

  return { profile, products, orders, earnings, loading, error, profileMissing, refresh: () => setReloadKey((key) => key + 1) }
}

function VendorProfileRequired() {
  return (
    <Panel>
      <h2 className="font-display text-lg font-bold">Set up your vendor profile</h2>
      <p className="mt-2 text-sm text-muted">Create your business profile before managing listings, orders, or earnings.</p>
      <Link to="/vendor/account" className="mt-4 inline-flex min-h-11 items-center rounded-control bg-brand px-4 font-semibold text-on-brand">Create vendor profile</Link>
    </Panel>
  )
}

type GradeDraft = {
  code: string
  name: string
  description: { en: string; sw: string }
  priceKes: string
  stock: string
  minimumOrderQuantity: string
  conditionDetails: { en: string; sw: string }
  includedItems: string
  warrantyDetails: { en: string; sw: string }
  returnConditions: { en: string; sw: string }
  images: string
  evidenceReference: string
}

function emptyGrade(): GradeDraft {
  return { code: '', name: '', description: { en: '', sw: '' }, priceKes: '', stock: '0', minimumOrderQuantity: '1', conditionDetails: { en: '', sw: '' }, includedItems: '', warrantyDetails: { en: '', sw: '' }, returnConditions: { en: '', sw: '' }, images: '', evidenceReference: '' }
}

function ProductGradeEditor({ product, onSaved }: { product: any; onSaved: () => void }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [enabled, setEnabled] = useState(Boolean(product.gradingEnabled))
  const [grades, setGrades] = useState<GradeDraft[]>(() => (product.qualityGrades ?? []).filter((grade: any) => grade.status !== 'archived').map((grade: any) => ({
    code: grade.code, name: grade.name, description: grade.description,
    priceKes: String(grade.priceKes), stock: String(grade.stock),
    minimumOrderQuantity: String(grade.minimumOrderQuantity), conditionDetails: grade.conditionDetails,
    includedItems: grade.includedItems.join(', '), warrantyDetails: grade.warrantyDetails,
    returnConditions: grade.returnConditions, images: (grade.images ?? []).join(', '), evidenceReference: grade.evidenceReference ?? '',
  })))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  function changeGrade(index: number, update: Partial<GradeDraft>) {
    setGrades((current) => current.map((grade, i) => {
      if (i !== index) return grade
      const next = { ...grade, ...update }
      if (update.name !== undefined && !grade.code) next.code = update.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
      return next
    }))
  }

  async function save() {
    if (!user) return setError('Sign in again to manage quality grades.')
    if (enabled && !grades.length) return setError('Add at least one grade before enabling quality grading.')
    const payload = grades.map((grade) => ({
      code: grade.code, name: grade.name.trim(), description: grade.description,
      priceKes: Number(grade.priceKes), stock: Number(grade.stock),
      minimumOrderQuantity: Number(grade.minimumOrderQuantity), conditionDetails: grade.conditionDetails,
      includedItems: grade.includedItems.split(',').map((item) => item.trim()).filter(Boolean),
      warrantyDetails: grade.warrantyDetails, returnConditions: grade.returnConditions,
      images: grade.images.split(',').map((item) => item.trim()).filter(Boolean),
      ...(grade.evidenceReference.trim() ? { evidenceReference: grade.evidenceReference.trim() } : {}),
    }))
    if (payload.some((grade) => !grade.name || !grade.code || !Number.isInteger(grade.priceKes) || grade.priceKes < 1 || !Number.isInteger(grade.stock) || grade.stock < 0 || !Number.isInteger(grade.minimumOrderQuantity) || grade.minimumOrderQuantity < 1)) {
      return setError('Each grade needs a name, unique code, valid KES price, stock, and minimum quantity.')
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await apiRequest(`/vendors/products/${product.id}/grades`, { method: 'PUT', body: JSON.stringify({ enabled, grades: payload }) }, user)
      setMessage('Saved. Grade definitions are hidden from buyers until operations approval.')
      onSaved()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save quality grades.')
    } finally { setSaving(false) }
  }

  return <div className="mt-4 w-full border-t border-line pt-4">
    <button type="button" onClick={() => setOpen((value) => !value)} className="min-h-10 text-sm font-semibold text-primary underline">{open ? 'Close grade settings' : `${product.gradingEnabled ? 'Manage' : 'Add'} quality grades`}</button>
    {open ? <div className="mt-3 space-y-4">
      <label className="flex min-h-11 items-center gap-2 text-sm font-medium"><input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} className="h-4 w-4 accent-primary" />Enable quality grading for this product</label>
      {grades.map((grade, index) => <div key={`${product.id}-${index}`} className="rounded-card border border-line bg-canvas p-3">
        <div className="flex items-center justify-between"><h3 className="font-semibold">Grade option {index + 1}</h3><button type="button" onClick={() => setGrades((current) => current.filter((_, i) => i !== index))} className="min-h-10 px-2 text-sm text-alert-ink">Remove</button></div>
        {product.qualityGrades?.[index]?.status ? <p className="mt-1 text-xs text-muted">Review status: {product.qualityGrades[index].status}{product.qualityGrades[index].moderationNote ? ` · ${product.qualityGrades[index].moderationNote}` : ''}</p> : null}
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <TextField id={`grade-name-${product.id}-${index}`} label="Grade name" value={grade.name} onChange={(event) => changeGrade(index, { name: event.target.value })} required />
          <TextField id={`grade-code-${product.id}-${index}`} label="Grade code" value={grade.code} onChange={(event) => changeGrade(index, { code: event.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-') })} required />
          <TextField id={`grade-price-${product.id}-${index}`} type="number" min="1" label="Price (KES)" value={grade.priceKes} onChange={(event) => changeGrade(index, { priceKes: event.target.value })} required />
          <TextField id={`grade-stock-${product.id}-${index}`} type="number" min="0" label="Available stock" value={grade.stock} onChange={(event) => changeGrade(index, { stock: event.target.value })} required />
          <TextField id={`grade-moq-${product.id}-${index}`} type="number" min="1" label="Minimum order quantity" value={grade.minimumOrderQuantity} onChange={(event) => changeGrade(index, { minimumOrderQuantity: event.target.value })} required />
          <TextField id={`grade-images-${product.id}-${index}`} label="Image URLs (comma separated)" value={grade.images} onChange={(event) => changeGrade(index, { images: event.target.value })} />
          <TextField id={`grade-evidence-${product.id}-${index}`} label="Evidence reference URL (for authenticity claims)" value={grade.evidenceReference} onChange={(event) => changeGrade(index, { evidenceReference: event.target.value })} />
          <TextField id={`grade-description-en-${product.id}-${index}`} label="Description (English)" value={grade.description.en} onChange={(event) => changeGrade(index, { description: { ...grade.description, en: event.target.value } })} />
          <TextField id={`grade-description-sw-${product.id}-${index}`} label="Description (Kiswahili)" value={grade.description.sw} onChange={(event) => changeGrade(index, { description: { ...grade.description, sw: event.target.value } })} />
          <TextField id={`grade-condition-en-${product.id}-${index}`} label="Condition / quality (English)" value={grade.conditionDetails.en} onChange={(event) => changeGrade(index, { conditionDetails: { ...grade.conditionDetails, en: event.target.value } })} />
          <TextField id={`grade-condition-sw-${product.id}-${index}`} label="Condition / quality (Kiswahili)" value={grade.conditionDetails.sw} onChange={(event) => changeGrade(index, { conditionDetails: { ...grade.conditionDetails, sw: event.target.value } })} />
          <TextField id={`grade-includes-${product.id}-${index}`} label="Included items (comma separated)" value={grade.includedItems} onChange={(event) => changeGrade(index, { includedItems: event.target.value })} />
          <TextField id={`grade-warranty-en-${product.id}-${index}`} label="Warranty (English)" value={grade.warrantyDetails.en} onChange={(event) => changeGrade(index, { warrantyDetails: { ...grade.warrantyDetails, en: event.target.value } })} />
          <TextField id={`grade-warranty-sw-${product.id}-${index}`} label="Warranty (Kiswahili)" value={grade.warrantyDetails.sw} onChange={(event) => changeGrade(index, { warrantyDetails: { ...grade.warrantyDetails, sw: event.target.value } })} />
          <TextField id={`grade-returns-en-${product.id}-${index}`} label="Return conditions (English)" value={grade.returnConditions.en} onChange={(event) => changeGrade(index, { returnConditions: { ...grade.returnConditions, en: event.target.value } })} />
          <TextField id={`grade-returns-sw-${product.id}-${index}`} label="Return conditions (Kiswahili)" value={grade.returnConditions.sw} onChange={(event) => changeGrade(index, { returnConditions: { ...grade.returnConditions, sw: event.target.value } })} />
        </div>
      </div>)}
      <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => setGrades((current) => [...current, emptyGrade()])} disabled={grades.length >= 8}>Add grade option</Button><Button onClick={() => void save()} disabled={saving}>{saving ? 'Saving...' : 'Save grade settings'}</Button></div>
      {error ? <p role="alert" className="text-sm text-alert-ink">{error}</p> : null}
      {message ? <p role="status" className="text-sm text-primary">{message}</p> : null}
      <p className="text-xs leading-5 text-muted">Descriptions must be accurate. Counterfeit or replica listings are prohibited. Authenticity, originality, brand, and certification claims require an evidence reference and operations review before publication.</p>
    </div> : null}
  </div>
}


export function VendorOverviewPage() {
  const { profile, products, orders, earnings, loading, error, profileMissing } = useVendorApi()
  const t = useT()

  if (loading) return <div role="status" aria-label="Loading vendor dashboard" className="space-y-4"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="glass-skeleton-card p-4"><Skeleton className="h-4 w-2/3 rounded" /><Skeleton className="mt-3 h-7 w-1/2 rounded" /><Skeleton className="mt-3 h-3 w-4/5 rounded" /></div>)}</div><div className="grid gap-4 lg:grid-cols-2"><div className="glass-skeleton-card h-64 p-5"><Skeleton className="h-5 w-1/3 rounded" /></div><div className="glass-skeleton-card h-64 p-5"><Skeleton className="h-5 w-1/3 rounded" /></div></div></div>
  if (error) return <p className="p-6 text-center text-sm text-alert-ink">{error}</p>
  if (profileMissing) return <VendorProfileRequired />
  if (!profile) return <EmptyState title="Vendor profile unavailable" body="Try reloading your vendor account." illustration={<DoodlePackage className="text-primary mx-auto mb-3" />} />

  const held = earnings?.heldKes ?? 0
  const released = earnings?.releasedKes ?? 0
  const pending = orders.filter((o: any) => !['released', 'refunded', 'cancelled', 'completed'].includes(o.orderStatus)).length

  return (
    <div>
      <PageTitle eyebrow={t('vendor')} title={`Welcome, ${profile.displayName}`} description="A clear view of orders, protected funds, and your shop health." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('newOrder')} value={String(pending)} detail={t('ordersInProgress')} icon={PackageCheck} />
        <StatCard label={t('heldFunds')} value={formatKes(held)} detail="Not withdrawable while held" icon={Wallet} />
        <StatCard label={t('releasedTotal')} value={formatKes(released)} detail="Released transactions" icon={CircleDollarSign} />
        <StatCard label={t('products')} value={String(products.length)} detail={`${orders.filter((o: any) => o.orderStatus === 'completed').length} completed orders`} icon={Store} />
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <Panel>
          <div className="flex items-center justify-between gap-3"><h2 className="font-display text-lg font-bold">{t('orders')}</h2><Link to="/vendor/orders" className="text-sm text-primary underline">{t('seeAll')}</Link></div>
          {orders.length ? <div className="mt-3 divide-y divide-line">{orders.slice(0, 4).map((order: any) => <Link key={order.id} to="/vendor/orders" className="flex items-center justify-between gap-3 py-3"><div><p className="font-medium">{order.id}</p><p className="mt-1 text-xs text-muted">{new Date(order.createdAt).toLocaleDateString()}</p></div><div className="text-right"><p className="font-semibold tabular-nums">{formatKes(order.amountKes)}</p><div className="mt-1"><StatePill tone="success">{order.orderStatus}</StatePill></div></div></Link>)}</div> : <p className="mt-4 text-sm text-muted">{t('noVendorOrders')}</p>}
        </Panel>
        <Panel>
          <h2 className="font-display text-lg font-bold">Shop health</h2>
          <div className="mt-4 flex items-center justify-between"><span className="text-sm text-muted">{t('verification')}</span><StatePill tone={profile.status === 'verified' ? 'success' : 'warning'}>{profile.status}</StatePill></div>
          <div className="mt-3 flex items-center justify-between"><span className="text-sm text-muted">City</span><span className="font-semibold">{profile.city}</span></div>
          <div className="mt-3 flex items-center justify-between"><span className="text-sm text-muted">Active listings</span><span className="font-semibold">{products.length}</span></div>
          <Link to="/vendor/account" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline">{t('verification')}<ArrowRight size={15} /></Link>
        </Panel>
      </div>
    </div>
  )
}

export function VendorOrdersPage() {
  const { user } = useAuth()
  const { orders: vendorOrders, loading, error: loadError, profileMissing } = useVendorApi()
  const t = useT()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function generateOtp(orderId: string) {
    if (!user) return
    setBusy(true)
    setError('')
    try {
      const { apiRequest } = await import('@/lib/api')
      const data = await apiRequest<{ otp: string; expiresAt: string }>(`/orders/${orderId}/delivery-otp`, { method: 'POST' }, user)
      setMessage(`Delivery OTP generated: ${data.otp} (expires ${new Date(data.expiresAt).toLocaleString()}). Share with buyer.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Failed to generate OTP')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div role="status" aria-label="Loading vendor orders" className="space-y-3">{Array.from({ length: 3 }, (_, index) => <div key={index} className="glass-skeleton-card p-5"><Skeleton className="h-5 w-2/5 rounded" /><Skeleton className="mt-4 h-4 w-3/5 rounded" /><Skeleton className="mt-5 h-10 w-full rounded-control" /></div>)}</div>
  if (loadError) return <p className="p-6 text-center text-sm text-alert-ink">{loadError}</p>
  if (profileMissing) return <VendorProfileRequired />

  return (
    <div>
      <PageTitle title={t('orders')} description="Orders for your shop. Payment totals exclude delivery fees." />
      {message ? <p role="status" className="mb-3 text-sm text-primary">{message}</p> : null}
      {error ? <Banner tone="alert">{error}</Banner> : null}
      {vendorOrders.length ? <div className="space-y-3">{vendorOrders.map((order: any) => {
        const amount = order.amountKes
        return (
          <Panel key={order.id}>
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display font-bold">{order.id}</h2><p className="mt-1 text-sm text-muted">{new Date(order.createdAt).toLocaleDateString()} · {order.address?.area}</p></div><div className="text-right"><p className="font-display font-semibold tabular-nums">{formatKes(amount)}</p><StatePill tone="success">{order.orderStatus}</StatePill></div></div>
            <p className="mt-3 text-sm text-muted">Buyer: {order.address?.name} · {order.address?.phone}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {order.orderStatus === 'placed' || order.orderStatus === 'preparing' ? <Button disabled={busy} onClick={() => generateOtp(order.id)}>{busy ? 'Generating...' : 'Generate delivery OTP'}</Button> : null}
              {order.orderStatus === 'out_for_delivery' ? <StatePill tone="info">Awaiting buyer confirmation</StatePill> : null}
              {order.orderStatus === 'delivered' ? <StatePill tone="warning">Awaiting auto-release</StatePill> : null}
              {order.orderStatus === 'disputed' ? <StatePill tone="error">Dispute open</StatePill> : null}
            </div>
          </Panel>
        )
      })}</div> : <EmptyState title={t('noVendorOrders')} body="New protected orders will appear here after payment is confirmed." illustration={<DoodleDelivery className="text-primary mx-auto mb-3" />} />}
    </div>
  )
}

const sampleImages = [
  { label: 'Floor lamp', image: '/media/lamp.jpg' },
  { label: 'Headphones', image: '/media/headphones.jpg' },
  { label: 'Woven basket', image: '/media/basket.jpg' },
  { label: 'Serving tray', image: '/media/tray.svg' },
]

export function VendorProductsPage() {
  const { user } = useAuth()
  const { products: vendorProducts, loading, error: loadError, profileMissing, refresh } = useVendorApi()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [nameSw, setNameSw] = useState('')
  const [description, setDescription] = useState('')
  const [descriptionSw, setDescriptionSw] = useState('')
  const [price, setPrice] = useState('')
  const [stock, setStock] = useState('')
  const [category, setCategory] = useState('home')
  const [image, setImage] = useState(sampleImages[0].image)
  const [submitting, setSubmitting] = useState(false)
  const t = useT()

  if (loading) return <p className="p-6 text-center text-sm text-muted">Loading products...</p>
  if (loadError) return <p className="p-6 text-center text-sm text-alert-ink">{loadError}</p>
  if (profileMissing) return <VendorProfileRequired />

  async function createListing(event: FormEvent) {
    event.preventDefault()
    const priceKes = Number(price)
    const stockCount = Number(stock)
    if (!name.trim() || !nameSw.trim() || !description.trim() || !descriptionSw.trim() || !Number.isInteger(priceKes) || priceKes < 1 || !Number.isInteger(stockCount) || stockCount < 0) {
      return setError('Complete both names and descriptions, and enter a valid price and stock count.')
    }
    if (!user) return setError('Sign in required.')
    setSubmitting(true)
    try {
      const { apiRequest } = await import('@/lib/api')
      await apiRequest('/vendors/products', {
        method: 'POST',
        body: JSON.stringify({
          category,
          name: { en: name.trim(), sw: nameSw.trim() },
          description: { en: description.trim(), sw: descriptionSw.trim() },
          priceKes,
          stock: stockCount,
          imageUrl: image,
        }),
      }, user)
      setName('')
      setNameSw('')
      setDescription('')
      setDescriptionSw('')
      setPrice('')
      setStock('')
      setShowForm(false)
      setError('')
      setMessage('Listing submitted for moderation.')
      refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Failed to create product')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageTitle title={t('products')} description="Manage price and stock. New or edited listings require operations review." action={<Button onClick={() => setShowForm((value) => !value)}><Plus size={17} className="mr-1" />{showForm ? t('close') : t('addProduct')}</Button>} />
      {message ? <Banner>{message}</Banner> : null}
      {showForm ? (
        <Panel className="mb-5">
          <h2 className="font-display text-lg font-bold">New listing</h2>
          <form onSubmit={createListing} className="mt-4 grid gap-4 sm:grid-cols-2">
            <TextField id="product-name-en" label={`${t('productName')} (${t('english')})`} value={name} onChange={(event) => setName(event.target.value)} required />
            <TextField id="product-name-sw" label={`${t('productName')} (${t('kiswahili')})`} value={nameSw} onChange={(event) => setNameSw(event.target.value)} required />
            <label className="block"><span className="mb-2 block text-sm font-medium">{t('category')}</span><select value={category} onChange={(event) => setCategory(event.target.value as CategoryId)} className="h-[52px] w-full rounded-control border border-line bg-surface px-4">{(['fashion', 'electronics', 'home', 'beauty', 'kids', 'grocery'] as CategoryId[]).map((item) => <option key={item} value={item}>{t(item === 'home' ? 'homeCat' : item)}</option>)}</select></label>
            <TextField id="product-price" type="number" min="1" label={`${t('price')} (KES)`} value={price} onChange={(event) => setPrice(event.target.value)} required />
            <TextField id="product-stock" type="number" min="0" label={t('stock')} value={stock} onChange={(event) => setStock(event.target.value)} required />
            <label className="block"><span className="mb-2 block text-sm font-medium">{t('sampleImage')}</span><select value={image} onChange={(event) => setImage(event.target.value)} className="h-[52px] w-full rounded-control border border-line bg-surface px-4">{sampleImages.map((item) => <option key={item.image} value={item.image}>{item.label}</option>)}</select></label>
            <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-medium">{t('description')} (English)</span><textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-control border border-line bg-surface p-3" required /></label>
            <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-medium">{t('description')} (Kiswahili)</span><textarea rows={3} value={descriptionSw} onChange={(event) => setDescriptionSw(event.target.value)} className="w-full rounded-control border border-line bg-surface p-3" required /></label>
            <p className="text-xs leading-5 text-muted sm:col-span-2">{t('listingReviewNote')}</p>
            {error ? <p role="alert" className="text-sm text-alert-ink sm:col-span-2">{error}</p> : null}
            <Button type="submit" className="sm:col-span-2" disabled={submitting}>{submitting ? 'Submitting...' : t('submitForReview')}</Button>
          </form>
        </Panel>
      ) : null}
      {loading ? <p className="text-sm text-muted">Loading products...</p> : null}
      {loadError ? <p className="text-sm text-alert-ink">{loadError}</p> : null}
      <div className="space-y-3">
        {vendorProducts.map((product: any) => {
          const gradePrices = (product.qualityGrades ?? []).filter((grade: any) => grade.status === 'approved' && grade.stock > 0).map((grade: any) => grade.priceKes)
          const gradeStock = (product.qualityGrades ?? []).reduce((sum: number, grade: any) => sum + (grade.stock ?? 0), 0)
          return (
            <Panel key={product.id} className="flex flex-wrap items-center gap-4">
              <img src={product.imageUrl || '/media/basket.jpg'} alt="" className="h-16 w-16 rounded-control object-cover" />
              <div className="min-w-0 flex-1"><h2 className="font-semibold">{product.name?.en ?? product.name}</h2><p className="mt-1 text-sm text-muted">{product.gradingEnabled && gradePrices.length ? `${formatKes(Math.min(...gradePrices))}–${formatKes(Math.max(...gradePrices))} across grades` : formatKes(product.priceKes)} · {product.status}</p><p className="mt-1 text-xs text-muted">Stock: {product.gradingEnabled ? gradeStock : product.stock} · {product.category}</p></div>
              <ProductGradeEditor product={product} onSaved={refresh} />
            </Panel>
          )
        })}
      </div>
    </div>
  )
}

export function VendorEarningsPage() {
  const { earnings, loading, error: loadError, profileMissing } = useVendorApi()
  const t = useT()

  if (loading) return <p className="p-6 text-center text-sm text-muted">Loading earnings...</p>
  if (loadError) return <p className="p-6 text-center text-sm text-alert-ink">{loadError}</p>
  if (profileMissing) return <VendorProfileRequired />

  const held = earnings?.heldKes ?? 0
  const released = earnings?.releasedKes ?? 0
  const refunds = earnings?.refundedKes ?? 0

  return (
    <div>
      <PageTitle title={t('earnings')} description="Funds held in escrow are not available for withdrawal. Released payouts need a backend payout integration." />
      <div className="grid gap-3 sm:grid-cols-3"><StatCard label={t('heldFunds')} value={formatKes(held)} detail="Not withdrawable" icon={Wallet} /><StatCard label={t('releasedTotal')} value={formatKes(released)} detail="Released transactions" icon={CircleDollarSign} /><StatCard label={t('refunded')} value={formatKes(refunds)} detail="Returned to buyer" /></div>
      <Panel className="mt-5">
        <h2 className="font-display text-lg font-bold">Earnings summary</h2>
        <p className="mt-3 text-sm text-muted">Held: {formatKes(held)} · Released: {formatKes(released)} · Refunded: {formatKes(refunds)}</p>
        <p className="mt-2 text-xs text-muted">Payout history requires a backend payout integration (not yet implemented).</p>
      </Panel>
    </div>
  )
}

export function VendorAccountPage() {
  const { user } = useAuth()
  const { profile, loading, error: loadError, profileMissing, refresh } = useVendorApi()
  const [displayName, setDisplayName] = useState('')
  const [businessDescription, setBusinessDescription] = useState('')
  const [location, setLocation] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const t = useT()

  useEffect(() => {
    if (!profile) return
    setDisplayName(profile.displayName)
    setBusinessDescription(profile.bio?.en ?? '')
    setLocation(profile.city)
  }, [profile])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const needsKyc = profileMissing || profile?.status !== 'verified'
    if (!displayName.trim() || !businessDescription.trim() || !location.trim() || (needsKyc && phone.replace(/\D/g, '').length < 10)) {
      setError(needsKyc
        ? 'Complete the business name, description, location, and a valid phone number.'
        : 'Complete the business name, description, and location.')
      return
    }
    if (!user) {
      setError('Sign in again to save vendor details.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')
    try {
      await apiRequest('/vendors/profile', {
        method: 'POST',
        body: JSON.stringify({
          displayName: displayName.trim(),
          city: location.trim(),
          bio: { en: businessDescription.trim(), sw: businessDescription.trim() },
        }),
      }, user)
      refresh()

      if (needsKyc) {
        await apiRequest('/vendors/kyc', {
          method: 'POST',
          body: JSON.stringify({
            note: `Contact phone: ${phone.trim()}. Business description: ${businessDescription.trim()}`,
          }),
        }, user)
      }

      setMessage(profile?.status === 'verified'
        ? 'Business profile saved.'
        : 'Business profile saved and submitted for verification.')
      refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save your vendor profile. Your entered details are still available to retry.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="p-6 text-center text-sm text-muted">Loading vendor profile...</p>
  if (loadError) return <p role="alert" className="p-6 text-center text-sm text-alert-ink">{loadError}</p>
  const verificationStatus = profile?.status ?? 'not_started'
  const needsKyc = profileMissing || verificationStatus !== 'verified'

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={t('account')} description={profileMissing ? 'Create your business profile to begin vendor onboarding.' : `${profile?.displayName} · ${profile?.city}`} />
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-lg font-bold">{t('verification')}</h2><p className="mt-1 text-sm text-muted">Vendor status is controlled by operations review.</p></div><StatePill tone={verificationStatus === 'verified' ? 'success' : 'warning'}>{verificationStatus === 'verified' ? t('approved') : verificationStatus === 'pending' ? t('pendingReview') : 'Not started'}</StatePill></div>
        <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <TextField id="business-name" label="Business name" maxLength={120} value={displayName} onChange={(event) => setDisplayName(event.target.value)} required />
          <TextField id="vendor-contact" label={needsKyc ? 'Contact phone' : 'Contact phone (optional)'} type="tel" maxLength={24} value={phone} onChange={(event) => setPhone(event.target.value)} required={needsKyc} />
          <TextField id="business-location" label="Operating location" maxLength={120} value={location} onChange={(event) => setLocation(event.target.value)} required />
          <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-medium">Business description</span><textarea rows={4} maxLength={500} value={businessDescription} onChange={(event) => setBusinessDescription(event.target.value)} className="w-full rounded-control border border-line bg-surface p-3" required /></label>
          {error ? <p role="alert" className="text-sm text-alert-ink sm:col-span-2">{error}</p> : null}
          {message ? <div className="sm:col-span-2"><Banner>{message}</Banner></div> : null}
          <p className="text-xs leading-5 text-muted sm:col-span-2">Identity documents and business photos are not uploaded or stored by this workflow.</p>
          <Button type="submit" variant={verificationStatus === 'verified' ? 'secondary' : 'primary'} className="sm:col-span-2" disabled={saving}>{saving ? 'Saving...' : verificationStatus === 'verified' ? 'Save profile' : t('continue')}</Button>
        </form>
      </Panel>
      <Panel className="mt-4">
        <h2 className="font-display text-lg font-bold">Verification steps</h2>
        <ol className="mt-3 space-y-3 text-sm">{['Business details received', 'Identity and location review', 'Operations decision', 'Verified listings become visible'].map((step, index) => <li key={step} className="flex items-start gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-trust text-xs font-semibold text-primary">{index + 1}</span><span>{step}</span></li>)}</ol>
      </Panel>
    </div>
  )
}

