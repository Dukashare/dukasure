import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, CircleDollarSign, PackageCheck, Plus, Store, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Banner, EmptyState } from '@/components/ui/Feedback'
import { getVendor, vendors as catalogVendors, type CategoryId } from '@/data/catalog'
import { formatKes } from '@/lib/format'
import { type OrderRecord } from '@/domain/orderState'
import { useApp, useT } from '@/store/AppState'
import { DemoNotice, PageTitle, Panel, StatePill, StatCard, useDateFormatter } from '@/app/shared'

function useVendorWorkspace() {
  const { activeVendorId, orders, products, vendors } = useApp()
  const vendor = getVendor(activeVendorId)
  const vendorOrders = orders.filter((order) => order.lines.some((line) => products.find((product) => product.id === line.productId)?.vendorId === activeVendorId))
  const vendorProducts = products.filter((product) => product.vendorId === activeVendorId)
  return { activeVendorId, vendor, vendorOrders, vendorProducts, vendors }
}

function orderAmount(order: OrderRecord) {
  return order.lines.reduce((total, line) => total + line.unitKes * line.quantity, 0)
}

function OrderState({ status }: { status: string }) {
  const t = useT()
  if (status === 'cancelled') return <StatePill>{t('cancelledOrders')}</StatePill>
  if (status === 'disputed') return <StatePill tone="error">{t('disputed')}</StatePill>
  if (status === 'released') return <StatePill tone="success">{t('released')}</StatePill>
  if (status === 'refunded') return <StatePill>{t('refunded')}</StatePill>
  if (status === 'pending_payment') return <StatePill tone="warning">Payment pending</StatePill>
  if (status === 'out_for_delivery') return <StatePill tone="info">{t('outForDelivery')}</StatePill>
  if (status === 'delivered') return <StatePill tone="warning">{t('delivered')}</StatePill>
  return <StatePill tone="success">{status === 'preparing' ? t('preparing') : t('heldFunds')}</StatePill>
}

export function VendorOverviewPage() {
  const { vendor, vendorOrders, vendorProducts, vendors } = useVendorWorkspace()
  const t = useT()
  const date = useDateFormatter()
  if (!vendor) return <EmptyState title="Vendor account unavailable" body="Choose a valid preview account." />
  const held = vendorOrders.filter((order) => ['funds_held', 'preparing', 'out_for_delivery', 'delivered', 'disputed'].includes(order.status)).reduce((sum, order) => sum + orderAmount(order), 0)
  const released = vendorOrders.filter((order) => order.status === 'released').reduce((sum, order) => sum + orderAmount(order), 0)
  const completed = vendorOrders.filter((order) => order.status === 'released').length
  const pending = vendorOrders.filter((order) => !['released', 'refunded', 'cancelled'].includes(order.status)).length
  return (
    <div>
      <PageTitle eyebrow={t('vendor')} title={`Good ${getGreeting()}, ${vendor.name}`} description="A clear view of orders, protected funds, and your shop health." />
      {vendors[vendor.id]?.status !== 'verified' ? <Banner tone="alert" title="Your shop is not yet verified">{vendors[vendor.id]?.note || 'Complete the verification checklist before accepting protected payments.'}</Banner> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('newOrder')} value={String(pending)} detail={t('ordersInProgress')} icon={PackageCheck} />
        <StatCard label={t('heldFunds')} value={formatKes(held)} detail="Not withdrawable while held" icon={Wallet} />
        <StatCard label={t('releasedTotal')} value={formatKes(released)} detail="Released demo transactions" icon={CircleDollarSign} />
        <StatCard label={t('products')} value={String(vendorProducts.length)} detail={`${completed} completed orders`} icon={Store} />
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <Panel>
          <div className="flex items-center justify-between gap-3"><h2 className="font-display text-lg font-bold">{t('orders')}</h2><Link to="/vendor/orders" className="text-sm text-primary underline">{t('seeAll')}</Link></div>
          {vendorOrders.length ? <div className="mt-3 divide-y divide-line">{vendorOrders.slice(0, 4).map((order) => <Link key={order.id} to="/vendor/orders" className="flex items-center justify-between gap-3 py-3"><div><p className="font-medium">{order.id}</p><p className="mt-1 text-xs text-muted">{date(order.createdAt)}</p></div><div className="text-right"><p className="font-semibold tabular-nums">{formatKes(orderAmount(order))}</p><div className="mt-1"><OrderState status={order.status} /></div></div></Link>)}</div> : <p className="mt-4 text-sm text-muted">{t('noVendorOrders')}</p>}
        </Panel>
        <Panel>
          <h2 className="font-display text-lg font-bold">Shop health</h2>
          <div className="mt-4 flex items-center justify-between"><span className="text-sm text-muted">{t('verification')}</span>{vendors[vendor.id]?.status === 'verified' ? <StatePill tone="success"><BadgeCheck size={14} />{t('approved')}</StatePill> : <StatePill tone="warning">{t('pendingReview')}</StatePill>}</div>
          <div className="mt-3 flex items-center justify-between"><span className="text-sm text-muted">Customer rating</span><span className="font-semibold">{vendor.trustScore == null ? '—' : `${(vendor.trustScore / 20).toFixed(1)} / 5`}</span></div>
          <div className="mt-3 flex items-center justify-between"><span className="text-sm text-muted">Active listings</span><span className="font-semibold">{vendorProducts.length}</span></div>
          <Link to="/vendor/account" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline">{t('verification')}<ArrowRight size={15} /></Link>
        </Panel>
      </div>
      <div className="mt-4"><DemoNotice>Totals use sample transactions and do not represent real payouts or withdrawable cash.</DemoNotice></div>
    </div>
  )
}

export function VendorOrdersPage() {
  const { activeVendorId, vendor, vendorOrders, vendorProducts, vendors } = useVendorWorkspace()
  const { apply } = useApp()
  const t = useT()
  const date = useDateFormatter()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const verified = vendor ? vendors[vendor.id]?.status === 'verified' : false

  function action(order: OrderRecord, type: 'prepare' | 'dispatch') {
    setError('')
    const result = type === 'prepare'
      ? apply(order.id, { type: 'start_preparing' })
      : apply(order.id, { type: 'dispatch', otp: String(Math.floor(1000 + Math.random() * 9000)) })
    if (!result) setError('Order was not found.')
    else if (!result.ok) setError(`Order action unavailable: ${result.error}`)
    else setMessage(type === 'prepare' ? 'Order moved to preparing.' : 'Order dispatched. A delivery code was generated for the buyer.')
  }

  return (
    <div>
      <PageTitle title={t('orders')} description={vendor ? `Orders for ${vendor.name}. Payment totals exclude delivery fees.` : undefined} />
      {!verified ? <Banner tone="alert" title={t('checkoutClosed')}>This seller cannot process orders until an administrator verifies the account.</Banner> : null}
      {message ? <p role="status" className="mb-3 text-sm text-primary">{message}</p> : null}
      {error ? <Banner tone="alert">{error}</Banner> : null}
      {vendorOrders.length ? <div className="space-y-3">{vendorOrders.map((order) => {
        const orderProducts = order.lines.map((line) => ({ line, product: vendorProducts.find((product) => product.id === line.productId) })).filter((item) => item.product)
        const amount = orderAmount(order)
        return (
          <Panel key={order.id}>
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display font-bold">{order.id}</h2><p className="mt-1 text-sm text-muted">{date(order.createdAt)} · {order.address.area}</p></div><div className="text-right"><p className="font-display font-semibold tabular-nums">{formatKes(amount)}</p><OrderState status={order.status} /></div></div>
            <div className="mt-4 border-t border-line pt-3">{orderProducts.map(({ line, product }) => product ? <p key={line.productId} className="text-sm">{product.name.en} <span className="text-muted">× {line.quantity}</span></p> : null)}</div>
            <p className="mt-3 text-sm text-muted">Buyer: {order.address.name} · {order.address.phone}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {order.status === 'funds_held' ? <Button disabled={!verified} onClick={() => action(order, 'prepare')}>{t('prepareOrder')}</Button> : null}
              {order.status === 'preparing' ? <Button disabled={!verified} onClick={() => action(order, 'dispatch')}>{t('markDispatched')}</Button> : null}
              {order.status === 'out_for_delivery' ? <StatePill tone="info">{t('awaitingCode')}</StatePill> : null}
              {order.status === 'delivered' ? <StatePill tone="warning">{t('awaitingBuyer')}</StatePill> : null}
              {order.status === 'disputed' ? <StatePill tone="error">{t('disputeOpen')}</StatePill> : null}
            </div>
          </Panel>
        )
      })}</div> : <EmptyState title={t('noVendorOrders')} body="New protected orders will appear here after payment is confirmed." />}
      <p className="mt-4 text-xs text-muted">Seller account: {vendor?.name ?? activeVendorId}. Vendor visibility is a local demo, not access control.</p>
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
  const { activeVendorId, vendor, vendorProducts } = useVendorWorkspace()
  const { addProduct, listings, setListingStatus, setProductStock, vendors } = useApp()
  const t = useT()
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [nameSw, setNameSw] = useState('')
  const [description, setDescription] = useState('')
  const [descriptionSw, setDescriptionSw] = useState('')
  const [price, setPrice] = useState('')
  const [stock, setStock] = useState('')
  const [category, setCategory] = useState<CategoryId>('home')
  const [image, setImage] = useState(sampleImages[0].image)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function createListing(event: FormEvent) {
    event.preventDefault()
    const priceKes = Number(price)
    const stockCount = Number(stock)
    if (!name.trim() || !nameSw.trim() || !description.trim() || !descriptionSw.trim() || !Number.isInteger(priceKes) || priceKes < 1 || !Number.isInteger(stockCount) || stockCount < 0) {
      return setError('Complete both names and descriptions, and enter a valid price and stock count.')
    }
    if (!vendor || vendors[vendor.id]?.status !== 'verified') return setError('Complete seller verification before creating listings.')
    addProduct({
      vendorId: activeVendorId,
      category,
      priceKes,
      stock: stockCount,
      image,
      name: { en: name.trim(), sw: nameSw.trim() },
      description: { en: description.trim(), sw: descriptionSw.trim() },
    })
    setName('')
    setNameSw('')
    setDescription('')
    setDescriptionSw('')
    setPrice('')
    setStock('')
    setShowForm(false)
    setError('')
    setMessage('Listing submitted for moderation. It will not appear in the marketplace until approved.')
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
            <Button type="submit" className="sm:col-span-2">{t('submitForReview')}</Button>
          </form>
        </Panel>
      ) : null}
      <div className="space-y-3">
        {vendorProducts.map((product) => {
          const listing = listings[product.id]
          return (
            <Panel key={product.id} className="flex flex-wrap items-center gap-4">
              <img src={product.image} alt="" className="h-16 w-16 rounded-control object-cover" />
              <div className="min-w-0 flex-1"><h2 className="font-semibold">{product.name.en}</h2><p className="mt-1 text-sm text-muted">{formatKes(product.priceKes)} · {listing?.status ?? 'pending'}</p><p className="mt-1 text-xs text-muted">{listing?.note || 'No moderation note'}</p></div>
              <label className="flex items-center gap-2 text-sm"><span>Stock</span><input type="number" min="0" value={product.stock} onChange={(event) => { const count = Number(event.target.value); if (Number.isInteger(count) && count >= 0) setProductStock(product.id, count) }} className="h-10 w-20 rounded-control border border-line px-2 tabular-nums" /></label>
              {listing?.status === 'approved' ? <Button variant="secondary" onClick={() => setListingStatus(product.id, 'archived')}>Archive</Button> : null}
              {listing?.status === 'archived' ? <Button variant="secondary" onClick={() => setListingStatus(product.id, 'pending')}>Resubmit</Button> : null}
            </Panel>
          )
        })}
      </div>
    </div>
  )
}

export function VendorEarningsPage() {
  const { vendorOrders } = useVendorWorkspace()
  const t = useT()
  const date = useDateFormatter()
  const held = vendorOrders.filter((order) => ['funds_held', 'preparing', 'out_for_delivery', 'delivered', 'disputed'].includes(order.status)).reduce((sum, order) => sum + orderAmount(order), 0)
  const released = vendorOrders.filter((order) => order.status === 'released').reduce((sum, order) => sum + orderAmount(order), 0)
  const refunds = vendorOrders.filter((order) => order.status === 'refunded').reduce((sum, order) => sum + orderAmount(order), 0)
  const rows = [...vendorOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <div>
      <PageTitle title={t('earnings')} description="Funds held in escrow are not available for withdrawal. Released payouts need a backend payout integration." />
      <div className="grid gap-3 sm:grid-cols-3"><StatCard label={t('heldFunds')} value={formatKes(held)} detail="Not withdrawable" icon={Wallet} /><StatCard label={t('releasedTotal')} value={formatKes(released)} detail="Released demo sales" icon={CircleDollarSign} /><StatCard label={t('refunded')} value={formatKes(refunds)} detail="Returned to buyer" /></div>
      <Panel className="mt-5">
        <h2 className="font-display text-lg font-bold">Transaction history</h2>
        {rows.length ? <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[35rem] text-left text-sm"><thead><tr className="border-b border-line text-xs text-muted"><th className="py-3 pr-3">Reference</th><th className="py-3 pr-3">Date</th><th className="py-3 pr-3">Type</th><th className="py-3 pr-3">Amount</th><th className="py-3">Status</th></tr></thead><tbody>{rows.map((order) => <tr key={order.id} className="border-b border-line last:border-0"><td className="py-3 pr-3 font-medium">{order.id}</td><td className="py-3 pr-3">{date(order.createdAt)}</td><td className="py-3 pr-3">{order.status === 'cancelled' ? t('cancelledOrders') : order.status === 'refunded' ? t('refunded') : order.status === 'released' ? t('released') : t('heldFunds')}</td><td className="py-3 pr-3 tabular-nums">{formatKes(orderAmount(order))}</td><td className="py-3"><OrderState status={order.status} /></td></tr>)}</tbody></table></div> : <p className="mt-4 text-sm text-muted">{t('noVendorOrders')}</p>}
      </Panel>
    </div>
  )
}

export function VendorAccountPage() {
  const { activeVendorId, setActiveVendorId, vendors, setVendorReview } = useApp()
  const vendor = getVendor(activeVendorId)
  const t = useT()
  const [businessDescription, setBusinessDescription] = useState(vendor?.bio.en ?? '')
  const [location, setLocation] = useState(vendor?.city ?? 'Nairobi')
  const [phone, setPhone] = useState('0712345678')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    setBusinessDescription(vendor?.bio.en ?? '')
    setLocation(vendor?.city ?? 'Nairobi')
  }, [vendor?.id])
  if (!vendor) return <EmptyState title="Vendor account unavailable" body="Choose a valid preview account." />
  const verificationStatus = vendors[vendor.id]?.status ?? vendor.status

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!businessDescription.trim() || !location.trim() || phone.replace(/\D/g, '').length < 10) return setError('Complete the business description, location, and a valid phone number.')
    setVendorReview(activeVendorId, 'pending', `Submitted for review. Contact: ${phone}. Location: ${location}. ${businessDescription.trim()}`)
    setMessage('Verification details saved to this browser and marked pending. An operations reviewer can approve or request changes.')
    setError('')
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={t('account')} description={`${vendor.name} · ${vendor.city}`} />
      <label className="mb-4 block max-w-sm"><span className="mb-2 block text-sm font-medium">Preview account</span><select value={activeVendorId} onChange={(event) => setActiveVendorId(event.target.value)} className="h-[52px] w-full rounded-control border border-line bg-surface px-4">{catalogVendors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-lg font-bold">{t('verification')}</h2><p className="mt-1 text-sm text-muted">Vendor status is controlled by operations review.</p></div><StatePill tone={verificationStatus === 'verified' ? 'success' : 'warning'}>{verificationStatus === 'verified' ? t('approved') : t('pendingReview')}</StatePill></div>
        {vendors[vendor.id]?.note ? <Banner tone={verificationStatus === 'verified' ? 'trust' : 'alert'}>{vendors[vendor.id].note}</Banner> : null}
        <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <TextField id="business-name" label="Business name" value={vendor.name} readOnly />
          <TextField id="vendor-contact" label="Contact phone" value={phone} onChange={(event) => setPhone(event.target.value)} required />
          <TextField id="business-location" label="Operating location" value={location} onChange={(event) => setLocation(event.target.value)} required />
          <div className="rounded-control border border-line bg-canvas p-3 text-sm"><p className="font-medium">{t('identityEvidence')}</p><p className="mt-1 text-xs leading-5 text-muted">{t('documentsNotStored')}</p></div>
          <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-medium">Business description</span><textarea rows={4} value={businessDescription} onChange={(event) => setBusinessDescription(event.target.value)} className="w-full rounded-control border border-line bg-surface p-3" required /></label>
          <div className="sm:col-span-2"><p className="text-sm font-medium">Business/stall photo</p><input type="file" accept="image/*" className="mt-2 block min-h-11 max-w-full text-sm file:mr-3 file:h-11 file:rounded-control file:border-0 file:bg-soft file:px-3" /><p className="mt-1 text-xs text-muted">Local preview only; file is not uploaded.</p></div>
          {error ? <p role="alert" className="text-sm text-alert-ink sm:col-span-2">{error}</p> : null}
          {message ? <Banner>{message}</Banner> : null}
          <Button type="submit" variant={verificationStatus === 'verified' ? 'secondary' : 'primary'} className="sm:col-span-2">{verificationStatus === 'verified' ? 'Request re-review' : t('continue')}</Button>
        </form>
      </Panel>
      <Panel className="mt-4">
        <h2 className="font-display text-lg font-bold">Verification steps</h2>
        <ol className="mt-3 space-y-3 text-sm">{['Business details received', 'Identity and location review', 'Operations decision', 'Verified listings become visible'].map((step, index) => <li key={step} className="flex items-start gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-trust text-xs font-semibold text-primary">{index + 1}</span><span>{step}</span></li>)}</ol>
      </Panel>
    </div>
  )
}

function getGreeting() {
  const hour = new Date().getHours()
  return hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'
}
