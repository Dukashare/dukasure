import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, BadgeCheck, CircleDollarSign, ClipboardCheck, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Banner, EmptyState, Skeleton } from '@/components/ui/Feedback'
import { TextField } from '@/components/ui/Field'
import { getVendor } from '@/data/catalog'
import { formatKes } from '@/lib/format'
import { useApp, useT } from '@/store/AppState'
import { DemoNotice, PageTitle, Panel, StatePill, StatCard, useDateFormatter } from '@/app/shared'
import { DoodleShield, DoodlePackage } from '@/components/doodles'
import { apiRequest } from '@/lib/api'
import { useAuth } from '@/store/AuthState'

function paymentState(status: string, t: ReturnType<typeof useT>) {
  if (status === 'pending_payment') return { label: t('pendingPayment'), tone: 'warning' as const }
  if (status === 'cancelled') return { label: t('cancelledOrders'), tone: 'neutral' as const }
  if (status === 'refunded') return { label: t('refunded'), tone: 'neutral' as const }
  if (status === 'released') return { label: t('released'), tone: 'success' as const }
  if (status === 'disputed') return { label: t('disputeOpen'), tone: 'error' as const }
  return { label: t('heldFunds'), tone: 'success' as const }
}

export function AdminOverviewPage() {
  const { orders, vendors, ordersLoading } = useApp()
  const t = useT()
  if (ordersLoading) return <div role="status" aria-label="Loading operations dashboard" className="space-y-5"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="glass-skeleton-card p-4"><Skeleton className="h-4 w-2/3 rounded" /><Skeleton className="mt-3 h-7 w-1/2 rounded" /><Skeleton className="mt-3 h-3 w-4/5 rounded" /></div>)}</div><div className="grid gap-4 lg:grid-cols-2">{[0, 1].map((item) => <div key={item} className="glass-skeleton-card h-64 p-5"><Skeleton className="h-5 w-1/3 rounded" /><Skeleton className="mt-6 h-12 w-full rounded" /><Skeleton className="mt-3 h-12 w-full rounded" /></div>)}</div></div>
  const pendingVendors = Object.values(vendors).filter((vendor) => ['pending', 'unverified'].includes(vendor.status)).length
  const held = orders.filter((order) => !['pending_payment', 'cancelled', 'released', 'refunded'].includes(order.status)).reduce((sum, order) => sum + order.amountKes, 0)
  const disputed = orders.filter((order) => order.status === 'disputed').length
  const released = orders.filter((order) => order.status === 'released').reduce((sum, order) => sum + order.amountKes, 0)
  return (
    <div>
      <PageTitle eyebrow="Operations" title="Trust & safety overview" description="Review sample platform activity and keep protected transactions moving fairly." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('pendingVendors')} value={String(pendingVendors)} detail="Seller reviews awaiting action" icon={ClipboardCheck} />
        <StatCard label={t('heldFunds')} value={formatKes(held)} detail="Held or in an open dispute" icon={ShieldCheck} />
        <StatCard label={t('openDisputes')} value={String(disputed)} detail="Require human review" icon={AlertTriangle} />
        <StatCard label={t('transactions')} value={String(orders.length)} detail={`${formatKes(released)} released in demo data`} icon={CircleDollarSign} />
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Panel>
          <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">{t('verification')}</h2><Link to="/admin/verification" className="text-sm text-primary underline">{t('seeAll')}</Link></div>
          {Object.entries(vendors).filter(([, state]) => state.status !== 'verified').map(([id, state]) => {
            const vendor = getVendor(id)
            return vendor ? <div key={id} className="mt-3 flex items-center justify-between gap-3 rounded-control bg-canvas p-3"><div><p className="font-medium">{vendor.name}</p><p className="text-xs text-muted">{state.status === 'rejected' ? 'Rejected · resubmission required' : t('pendingReview')}</p></div><StatePill tone={state.status === 'rejected' ? 'error' : 'warning'}>{state.status}</StatePill></div> : null
          })}
        </Panel>
        <Panel>
          <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">{t('openDisputes')}</h2><Link to="/admin/disputes" className="text-sm text-primary underline">{t('seeAll')}</Link></div>
          {orders.filter((order) => order.status === 'disputed').length ? orders.filter((order) => order.status === 'disputed').map((order) => <Link key={order.id} to="/admin/disputes" className="mt-3 flex items-center justify-between rounded-control bg-alert p-3"><span className="font-medium">{order.id}</span><span className="text-sm text-alert-ink">{order.disputeReason?.split(':')[0]}</span></Link>) : <p className="mt-3 text-sm text-muted">{t('noDisputes')}</p>}
        </Panel>
      </div>
      <div className="mt-4"><DemoNotice>These counts are derived from local sample records. Administrative decisions and permissions must be enforced and audited by a trusted backend before launch.</DemoNotice></div>
    </div>
  )
}

export function AdminVerificationPage() {
  const { vendors, setVendorReview } = useApp()
  const t = useT()
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const queue = Object.entries(vendors).filter(([, state]) => state.status !== 'verified')

  function decide(id: string, decision: 'verified' | 'pending' | 'rejected') {
    const reason = reasons[id]?.trim() ?? ''
    if (decision !== 'verified' && reason.length < 8) return setError(`Add a review note of at least 8 characters for ${getVendor(id)?.name ?? id}.`)
    setVendorReview(id, decision, reason || 'Approved after sample document review.')
    setMessage(`${getVendor(id)?.name ?? id}: ${decision === 'verified' ? 'verified' : decision === 'rejected' ? 'rejected; resubmission required' : 'additional information requested'}.`)
    setError('')
  }

  return (
    <div>
      <PageTitle title={t('verification')} description="Review submitted seller information and record a reason for every non-approval decision." />
      <div className="mb-4"><DemoNotice>Vendor records and documents are not connected to a trusted verification queue. Decisions are disabled to prevent a local preview from being mistaken for a real KYC action.</DemoNotice></div>
      {message ? <Banner>{message}</Banner> : null}
      {error ? <Banner tone="alert">{error}</Banner> : null}
      {queue.length ? <div className="space-y-4">{queue.map(([id, state]) => {
        const vendor = getVendor(id)
        if (!vendor) return null
        return (
          <Panel key={id}>
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display text-lg font-bold">{vendor.name}</h2><p className="mt-1 text-sm text-muted">{vendor.owner} · {vendor.city} · Since {vendor.since}</p></div><StatePill tone={state.status === 'rejected' ? 'error' : 'warning'}>{state.status}</StatePill></div>
            <p className="mt-3 text-sm leading-6">{vendor.bio.en}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-control bg-canvas p-3"><p className="text-xs font-medium uppercase tracking-wide text-muted">Identity evidence</p><p className="mt-1 text-sm">Not stored in this preview</p></div>
              <div className="rounded-control bg-canvas p-3"><p className="text-xs font-medium uppercase tracking-wide text-muted">Business evidence</p><p className="mt-1 text-sm">Not stored in this preview</p></div>
            </div>
            <label className="mt-4 block"><span className="mb-2 block text-sm font-medium">Review note / decision reason</span><textarea rows={2} value={reasons[id] ?? state.note} onChange={(event) => setReasons((prev) => ({ ...prev, [id]: event.target.value }))} className="w-full rounded-control border border-line bg-surface p-3" placeholder="Explain what is approved or what needs attention." /></label>
            <div className="mt-3 flex flex-wrap gap-2"><Button disabled onClick={() => decide(id, 'verified')}><BadgeCheck size={16} className="mr-1" />{t('approveVendor')}</Button><Button disabled variant="secondary" onClick={() => decide(id, 'pending')}>{t('requestChanges')}</Button><Button disabled variant="danger" onClick={() => decide(id, 'rejected')}>Reject application</Button></div>
          </Panel>
        )
      })}</div> : <EmptyState title="Verification queue is clear" body="New vendor applications will appear here." illustration={<DoodleShield className="text-primary mx-auto mb-3" />} />}
      <p className="mt-4 text-xs leading-5 text-muted">Identity documents and selfies are intentionally not exposed in this UI. A production review queue must load them through permission-checked, short-lived access.</p>
    </div>
  )
}

export function AdminListingsPage() {
  const { products, listings, setListingStatus } = useApp()
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const pending = products.filter((product) => listings[product.id]?.status === 'pending')
  const other = products.filter((product) => ['rejected', 'archived'].includes(listings[product.id]?.status ?? ''))

  function moderate(productId: string, status: 'approved' | 'rejected') {
    const note = notes[productId]?.trim() ?? ''
    if (status === 'rejected' && note.length < 8) return setError('Add a rejection reason of at least 8 characters.')
    setListingStatus(productId, status, note || 'Approved after sample content review.')
    setError('')
  }

  return (
    <div>
      <PageTitle title="Listing moderation" description="Approve or reject listings before they appear in buyer search." action={<Link to="/admin/product-grades" className="inline-flex min-h-11 items-center rounded-control border border-line px-4 text-sm font-semibold text-primary">Review product grades</Link>} />
      <div className="mb-4"><DemoNotice>Moderation records are local preview data, not a server-enforced queue. Decisions are disabled until backend moderation and audit logging are connected.</DemoNotice></div>
      {error ? <Banner tone="alert">{error}</Banner> : null}
      {pending.length ? <div className="space-y-3">{pending.map((product) => {
        const vendor = getVendor(product.vendorId)
        return (
          <Panel key={product.id}>
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display font-bold">{product.name.en}</h2><p className="mt-1 text-sm text-muted">{vendor?.name} · {formatKes(product.priceKes)} · {product.stock} in stock</p></div><StatePill tone="warning">Pending review</StatePill></div>
            <p className="mt-3 text-sm leading-6">{product.description.en}</p>
            <label className="mt-3 block"><span className="mb-2 block text-sm font-medium">Moderation note</span><textarea rows={2} value={notes[product.id] ?? ''} onChange={(event) => setNotes((prev) => ({ ...prev, [product.id]: event.target.value }))} className="w-full rounded-control border border-line bg-surface p-3" /></label>
            <div className="mt-3 flex gap-2"><Button disabled onClick={() => moderate(product.id, 'approved')}>Approve listing</Button><Button disabled variant="danger" onClick={() => moderate(product.id, 'rejected')}>Reject listing</Button></div>
          </Panel>
        )
      })}</div> : <EmptyState title="No listings awaiting moderation" body="New vendor listings will appear here before publication." illustration={<DoodlePackage className="text-primary mx-auto mb-3" />} />}
      {other.length ? <Panel className="mt-5"><h2 className="font-display text-lg font-bold">Previously reviewed</h2><div className="mt-3 divide-y divide-line">{other.map((product) => <div key={product.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{product.name.en}</p><p className="text-xs text-muted">{listings[product.id]?.note}</p></div><div className="flex items-center gap-2"><StatePill tone={listings[product.id]?.status === 'rejected' ? 'error' : 'neutral'}>{listings[product.id]?.status}</StatePill>{listings[product.id]?.status === 'rejected' ? <Button disabled variant="secondary" onClick={() => setListingStatus(product.id, 'approved', 'Approved after resubmission.')}>Approve</Button> : null}</div></div>)}</div></Panel> : null}
    </div>
  )
}

type PendingGrade = {
  id: string
  productId: string
  name: string
  code: string
  description: { en: string; sw: string }
  conditionDetails: { en: string; sw: string }
  includedItems: string[]
  warrantyDetails: { en: string; sw: string }
  returnConditions: { en: string; sw: string }
  images: string[]
  evidenceReference: string | null
  priceKes: number
  stock: number
  minimumOrderQuantity: number
  productName: { en: string; sw: string }
  category: string
  vendorName: string
}

type GradePolicy = { id: string; code: string; name: string; definition: { en: string; sw: string }; status: 'active' | 'archived'; updatedAt: string }

export function AdminProductGradesPage() {
  const { user } = useAuth()
  const [grades, setGrades] = useState<PendingGrade[]>([])
  const [policies, setPolicies] = useState<GradePolicy[]>([])
  const [policyCode, setPolicyCode] = useState('')
  const [policyName, setPolicyName] = useState('')
  const [policyEn, setPolicyEn] = useState('')
  const [policySw, setPolicySw] = useState('')
  const [policyStatus, setPolicyStatus] = useState<'active' | 'archived'>('active')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')

  useEffect(() => {
    if (!user) { setLoading(false); return }
    let cancelled = false
    Promise.all([
      apiRequest<{ grades: PendingGrade[] }>('/moderation/product-grades', {}, user),
      apiRequest<{ policies: GradePolicy[] }>('/moderation/product-grade-policies', {}, user),
    ])
      .then(([gradeResult, policyResult]) => { if (!cancelled) { setGrades(gradeResult.grades); setPolicies(policyResult.policies) } })
      .catch((reason) => { if (!cancelled) setError(reason instanceof Error ? reason.message : 'Could not load grade reviews.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [user])

  async function decide(grade: PendingGrade, decision: 'approved' | 'rejected') {
    const note = notes[grade.id]?.trim() ?? ''
    if (note.length < 8) {
      setError('Add a moderation note of at least 8 characters before deciding.')
      return
    }
    if (!user) return setError('Sign in again to moderate product grades.')
    setBusyId(grade.id)
    setError('')
    try {
      await apiRequest(`/moderation/product-grades/${grade.id}`, { method: 'PATCH', body: JSON.stringify({ decision, note }) }, user)
      setGrades((current) => current.filter((item) => item.id !== grade.id))
      setMessage(`${grade.name} for ${grade.productName.en} was ${decision}.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save moderation decision.')
    } finally { setBusyId('') }
  }

  async function savePolicy(event: FormEvent) {
    event.preventDefault()
    if (!user) return setError('Sign in again to update grading policies.')
    const code = policyCode.trim().toLowerCase()
    if (!code || !policyName.trim() || !policyEn.trim()) return setError('Enter a policy code, name and English definition.')
    setError('')
    try {
      await apiRequest(`/moderation/product-grade-policies/${encodeURIComponent(code)}`, {
        method: 'PUT',
        body: JSON.stringify({ name: policyName.trim(), definition: { en: policyEn.trim(), sw: policySw.trim() }, status: policyStatus }),
      }, user)
      const updated: GradePolicy = { id: policies.find((policy) => policy.code === code)?.id ?? crypto.randomUUID(), code, name: policyName.trim(), definition: { en: policyEn.trim(), sw: policySw.trim() }, status: policyStatus, updatedAt: new Date().toISOString() }
      setPolicies((current) => [...current.filter((policy) => policy.code !== code), updated].sort((a, b) => a.name.localeCompare(b.name)))
      setMessage(`Grading policy “${updated.name}” saved.`)
      setPolicyCode(''); setPolicyName(''); setPolicyEn(''); setPolicySw(''); setPolicyStatus('active')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save grading policy.')
    }
  }

  return <div>
    <PageTitle title="Quality grade review" description="Review vendor-supplied grade descriptions, prices, inventory, inclusions, warranty, return terms, and images before publication." action={<Link to="/admin/listings" className="inline-flex min-h-11 items-center text-sm text-primary underline">Back to listings</Link>} />
    {message ? <Banner>{message}</Banner> : null}
    {error ? <Banner tone="alert">{error}</Banner> : null}
    {loading ? <p role="status" className="py-8 text-center text-sm text-muted">Loading grade reviews...</p> : grades.length ? <div className="space-y-4">{grades.map((grade) => <Panel key={grade.id}>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display text-lg font-bold">{grade.productName.en} · {grade.name}</h2><p className="mt-1 text-sm text-muted">{grade.vendorName} · {grade.category} · {grade.code}</p></div><StatePill tone="warning">Pending review</StatePill></div>
      <p className="mt-3 text-sm">{grade.description.en}</p><p className="mt-1 text-sm text-muted">{grade.description.sw}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><p className="rounded-control bg-canvas p-3 text-sm"><strong>Condition:</strong> {grade.conditionDetails.en} {grade.conditionDetails.sw}</p><p className="rounded-control bg-canvas p-3 text-sm"><strong>Included:</strong> {grade.includedItems.join(', ') || 'Not stated'}</p><p className="rounded-control bg-canvas p-3 text-sm"><strong>Warranty:</strong> {grade.warrantyDetails.en || grade.warrantyDetails.sw || 'Not stated'}</p><p className="rounded-control bg-canvas p-3 text-sm"><strong>Returns:</strong> {grade.returnConditions.en || grade.returnConditions.sw || 'Not stated'}</p></div>
      <p className="mt-3 text-sm font-semibold">{formatKes(grade.priceKes)} · {grade.stock} available · MOQ {grade.minimumOrderQuantity}</p>
      {grade.images.length ? <div className="mt-3 flex gap-2 overflow-x-auto">{grade.images.map((image) => <img key={image} src={image} alt={`${grade.name} submitted product image`} className="h-24 w-24 rounded-control object-cover" />)}</div> : null}
      {grade.evidenceReference ? <p className="mt-3 text-sm">Submitted evidence reference: <a href={grade.evidenceReference} target="_blank" rel="noreferrer" className="text-primary underline">Review evidence</a></p> : <p className="mt-3 text-sm text-muted">No authenticity evidence reference submitted.</p>}
      <label className="mt-4 block"><span className="mb-2 block text-sm font-medium">Moderation note / evidence review note</span><textarea rows={2} value={notes[grade.id] ?? ''} onChange={(event) => setNotes((current) => ({ ...current, [grade.id]: event.target.value }))} className="w-full rounded-control border border-line bg-surface p-3" /></label>
      <div className="mt-3 flex gap-2"><Button disabled={busyId === grade.id} onClick={() => void decide(grade, 'approved')}>Approve grade</Button><Button disabled={busyId === grade.id} variant="danger" onClick={() => void decide(grade, 'rejected')}>Reject grade</Button></div>
      <p className="mt-3 text-xs leading-5 text-muted">Approval requires review of factual condition and evidence for any claims that could imply authenticity or certification.</p>
    </Panel>)}</div> : <EmptyState title="No grades await review" body="Vendor grade options will appear here for review before buyers can select them." illustration={<DoodlePackage className="text-primary mx-auto mb-3" />} />}
    <Panel className="mt-6">
      <h2 className="font-display text-lg font-bold">Grading policy definitions</h2>
      <p className="mt-1 text-sm text-muted">Maintain approved English and Kiswahili guidance for the grade standards vendors should follow.</p>
      {policies.length ? <div className="mt-3 divide-y divide-line">{policies.map((policy) => <div key={policy.id} className="flex flex-wrap items-start justify-between gap-3 py-3"><div><p className="font-semibold">{policy.name} <span className="text-xs font-normal text-muted">({policy.code})</span> · {policy.status}</p><p className="mt-1 text-sm text-muted">{policy.definition.en}</p><p className="mt-1 text-xs text-muted">{policy.definition.sw}</p></div><Button variant="secondary" onClick={() => { setPolicyCode(policy.code); setPolicyName(policy.name); setPolicyEn(policy.definition.en); setPolicySw(policy.definition.sw); setPolicyStatus(policy.status) }}>Edit</Button></div>)}</div> : <p className="mt-3 text-sm text-muted">No policy definitions added yet.</p>}
      <form onSubmit={(event) => void savePolicy(event)} className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
        <TextField id="grade-policy-code" label="Policy code" value={policyCode} onChange={(event) => setPolicyCode(event.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-'))} required />
        <TextField id="grade-policy-name" label="Policy name" value={policyName} onChange={(event) => setPolicyName(event.target.value)} required />
        <label className="block"><span className="mb-2 block text-sm font-medium">Definition (English)</span><textarea rows={3} value={policyEn} onChange={(event) => setPolicyEn(event.target.value)} className="w-full rounded-control border border-line bg-surface p-3" required /></label>
        <label className="block"><span className="mb-2 block text-sm font-medium">Definition (Kiswahili)</span><textarea rows={3} value={policySw} onChange={(event) => setPolicySw(event.target.value)} className="w-full rounded-control border border-line bg-surface p-3" /></label>
        <label className="block"><span className="mb-2 block text-sm font-medium">Status</span><select value={policyStatus} onChange={(event) => setPolicyStatus(event.target.value as 'active' | 'archived')} className="h-[52px] w-full rounded-control border border-line bg-surface px-4"><option value="active">Active</option><option value="archived">Archived</option></select></label>
        <Button type="submit" className="self-end">Save policy definition</Button>
      </form>
    </Panel>
  </div>
}

export function AdminTransactionsPage({ auditOnly = false }: { auditOnly?: boolean }) {
  const { adminAudit, orders } = useApp()
  const t = useT()
  const date = useDateFormatter()
  if (auditOnly) {
    const entries = [
      ...adminAudit.map((entry) => ({ id: entry.id, at: entry.at, target: `${entry.targetType}: ${entry.targetId}`, action: entry.action, reason: entry.reason })),
      ...orders.flatMap((order) => order.audit.map((entry) => ({ id: entry.id, at: entry.at, target: order.id, action: `${entry.from} → ${entry.to}`, reason: entry.reason }))),
    ].sort((a, b) => b.at.localeCompare(a.at))
    return (
      <div>
        <PageTitle title={t('audit')} description="Local audit trail for seller/listing decisions and order state transitions." />
        <Panel>
          {entries.length ? <div className="space-y-3">{entries.map((entry) => <div key={entry.id} className="border-b border-line pb-3 last:border-0"><div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{entry.action}</p><p className="text-xs text-muted">{date(entry.at)}</p></div><p className="mt-1 text-sm text-muted">{entry.target} · {entry.reason || 'No note'}</p></div>)}</div> : <p className="text-sm text-muted">{t('auditBody')}</p>}
        </Panel>
      </div>
    )
  }

  return (
    <div>
      <PageTitle title={t('transactions')} description="Payment state is derived from the order state machine, not from client-side payment initiation." />
      <Panel>
        {orders.length ? <div className="space-y-3">{orders.map((order) => {
          const payment = paymentState(order.status, t)
          return <div key={order.id} className="grid gap-2 border-b border-line pb-3 last:border-0 sm:grid-cols-[1fr_1fr_auto] sm:items-center"><div><p className="font-semibold">{order.id}</p><p className="mt-1 text-xs text-muted">{order.address.name} · {order.mpesaPhone} · {date(order.createdAt)}</p></div><p className="text-sm text-muted">Order status: {order.status.replaceAll('_', ' ')}</p><div className="flex items-center justify-between gap-3 sm:justify-end"><span className="font-display font-semibold tabular-nums">{formatKes(order.amountKes)}</span><StatePill tone={payment.tone}>{payment.label}</StatePill></div></div>
        })}</div> : <p className="text-sm text-muted">{t('paymentsEmpty')}</p>}
      </Panel>
      <div className="mt-4"><DemoNotice>These records are local preview data. M-Pesa callbacks can record confirmed collections, but provider-backed refunds, vendor payouts, reconciliation, and live operational reporting are not implemented.</DemoNotice></div>
    </div>
  )
}

export function AdminDisputesPage() {
  const { orders, apply } = useApp()
  const date = useDateFormatter()
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const disputes = orders.filter((order) => order.status === 'disputed')
  function resolve(orderId: string, favor: 'buyer' | 'vendor') {
    const note = notes[orderId]?.trim() ?? ''
    if (note.length < 10) return setError('Enter an explanation of at least 10 characters for the resolution.')
    const result = apply(orderId, { type: 'resolve', favor, reason: note })
    if (!result) setError('The selected order no longer exists.')
    else if (!result.ok) setError(`Resolution not applied: ${result.error}`)
    else setError('')
  }
  return (
    <div>
      <PageTitle title="Dispute cases" description="Review the order history and record a reason before resolving. Active disputes block automatic release." />
      <div className="mb-4"><DemoNotice>Dispute resolution is disabled because provider-confirmed refunds and vendor payouts are not integrated. No funds will be represented as moved from this preview.</DemoNotice></div>
      {error ? <Banner tone="alert">{error}</Banner> : null}
      {disputes.length ? <div className="space-y-4">{disputes.map((order) => <Panel key={order.id}>
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display font-bold">{order.id}</h2><p className="mt-1 text-sm text-muted">{order.address.name} · {formatKes(order.amountKes)}</p></div><StatePill tone="warning">Submitted</StatePill></div>
        <div className="mt-3 rounded-control border border-[var(--ds-gold-rim)] bg-[var(--ds-gold-soft)] p-3 text-sm text-gold-ink"><p className="font-medium">{order.disputeReason?.split(':')[0] ?? 'Reported issue'}</p><p className="mt-1">{order.disputeReason?.split(':').slice(1).join(':').trim() || 'No extra details supplied.'}</p></div>
        <p className="mt-3 text-sm font-medium">Next action: Operations review. No seller-response deadline is configured in the current workflow.</p>
        <p className="mt-3 text-xs text-muted">Opened: {date(order.audit.at(-1)?.at ?? order.createdAt)} · Target resolution: 48 hours</p>
        <label className="mt-4 block"><span className="mb-2 block text-sm font-medium">Resolution explanation (required)</span><textarea rows={3} minLength={10} value={notes[order.id] ?? ''} onChange={(event) => setNotes((prev) => ({ ...prev, [order.id]: event.target.value }))} className="w-full rounded-control border border-line bg-surface p-3" placeholder="Summarize evidence reviewed and why this outcome is fair." /></label>
        <div className="mt-3 flex flex-wrap gap-2"><Button disabled variant="secondary" onClick={() => resolve(order.id, 'buyer')}>{'Refund buyer'}</Button><Button disabled onClick={() => resolve(order.id, 'vendor')}>{'Release to vendor'}</Button></div>
      </Panel>)}</div> : <EmptyState title="No open disputes" body="New buyer reports will be listed here with their order timeline." illustration={<DoodleShield className="text-primary mx-auto mb-3" />} />}
    </div>
  )
}

export function AdminUsersPage() {
  const { vendors, orders } = useApp()
  const t = useT()
  const rows = [
    { name: 'Jane Achieng', role: 'Buyer', contact: '0712 345 678', state: 'Preview account' },
    ...Object.entries(vendors).map(([id, state]) => ({ name: getVendor(id)?.name ?? id, role: 'Vendor', contact: getVendor(id)?.city ?? '—', state: state.status })),
    { name: 'Dukasure Operations', role: 'Operations', contact: 'Staff preview', state: 'Local-only role selector' },
  ]
  return (
    <div>
      <PageTitle title={t('users')} description="Sample directory records only. Contact details and identity evidence must be access-controlled in production." />
      <Panel>
        <p className="mb-3 text-sm text-muted">{t('usersBody')} · {orders.length} sample orders</p>
        <div className="space-y-2">{rows.map((row) => <div key={`${row.role}-${row.name}`} className="grid gap-1 rounded-control bg-canvas p-3 sm:grid-cols-[1.2fr_0.7fr_1fr_1fr] sm:items-center"><span className="font-medium">{row.name}</span><span className="text-sm text-muted">{row.role}</span><span className="text-sm text-muted">{row.contact}</span><span className="text-xs text-muted">{row.state}</span></div>)}</div>
      </Panel>
      <div className="mt-4"><DemoNotice>Role switching is not authentication. This screen exposes no national ID numbers or uploaded documents.</DemoNotice></div>
    </div>
  )
}
