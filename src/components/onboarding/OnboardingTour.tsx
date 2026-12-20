import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Check, ChevronLeft, ChevronRight, CircleHelp, X } from 'lucide-react'
import { useAuth } from '@/store/AuthState'

type TourStep = { title: string; body: string; to: string; action: string }

const memberSteps: Record<'buyer' | 'vendor' | 'operations', TourStep[]> = {
  buyer: [
    { title: 'Explore the marketplace', body: 'Search products and sellers, browse six categories, and open verified seller profiles from the marketplace.', to: '/explore', action: 'Explore products' },
    { title: 'Find the right listing quickly', body: 'Use quick price filters, seller verification, in-stock availability, category and quality-grade filters. Sort by relevance, popularity, rating, newest, or price.', to: '/explore', action: 'Try filters and sorting' },
    { title: 'Compare before you choose', body: 'Open a product to review seller details, ratings, quality grades, prices, stock, minimum order quantity, included items, and warranty or return information.', to: '/explore', action: 'Compare products' },
    { title: 'Shop with protection', body: 'Review payment protection details and the order release policy. If an order has a problem, report it to open a dispute before funds are released.', to: '/explore', action: 'Browse protected listings' },
    { title: 'Your cart and checkout', body: 'Adjust quantities, review delivery details, and place your order from the cart. Payment availability and order status are shown clearly during checkout.', to: '/cart', action: 'Open cart' },
    { title: 'Track orders and leave reviews', body: 'Follow preparation and delivery updates, confirm receipt with your delivery code, review completed purchases, or open an order dispute.', to: '/orders', action: 'View orders' },
    { title: 'Manage your account', body: 'Update your profile, switch buyer or seller role, choose a language, and set your appearance preference.', to: '/profile', action: 'Open profile' },
  ],
  vendor: [
    { title: 'Your shop dashboard', body: 'See a summary of listings, orders, delivery activity, and shop health from one place.', to: '/vendor', action: 'Open dashboard' },
    { title: 'Set up and verify your shop', body: 'Add your business name, description, location, and contact details. Operations reviews submitted identity and business evidence.', to: '/vendor/account', action: 'Set up shop' },
    { title: 'Create product listings', body: 'Add clear product descriptions, photos, category, price, stock, and minimum order quantities. Submitted listings go through moderation before publication.', to: '/vendor/products', action: 'Manage products' },
    { title: 'Describe quality accurately', body: 'Where enabled, define quality grades with separate prices, stock, condition, included items, warranty, and return details. Evidence may be reviewed by Operations.', to: '/vendor/products', action: 'Review product grades' },
    { title: 'Manage orders and delivery', body: 'Review new orders, prepare them, mark dispatch, and follow the delivery confirmation steps.', to: '/vendor/orders', action: 'View orders' },
    { title: 'Review earnings', body: 'Check recorded earnings and payment or payout status for shop orders.', to: '/vendor/earnings', action: 'View earnings' },
  ],
  operations: [
    { title: 'Operations overview', body: 'Review marketplace activity, pending work, financial summaries, and operational status.', to: '/admin', action: 'Open overview' },
    { title: 'Verify sellers', body: 'Review vendor profiles and their submitted identity or business evidence before approving or requesting changes.', to: '/admin/verification', action: 'Review verification' },
    { title: 'Moderate product listings', body: 'Inspect submitted product details and decide whether listings can appear in the marketplace.', to: '/admin/listings', action: 'Review listings' },
    { title: 'Review quality grades', body: 'Check grade definitions, condition claims, evidence, and grading policy before approval.', to: '/admin/product-grades', action: 'Open grade review' },
    { title: 'Track transactions', body: 'Review payment records, order state changes, and transaction references.', to: '/admin/transactions', action: 'View transactions' },
    { title: 'Resolve disputes', body: 'Review buyer and vendor evidence, record a resolution, and follow the resulting refund or release.', to: '/admin/disputes', action: 'Manage disputes' },
    { title: 'Accounts and audit history', body: 'Review marketplace roles in the user directory and inspect audit records for important state changes.', to: '/admin/users', action: 'View users' },
  ],
}

function readComplete(key: string) {
  try { return window.localStorage.getItem(key) === 'complete' } catch { return false }
}

function saveComplete(key: string) {
  try { window.localStorage.setItem(key, 'complete') } catch { /* Tour remains usable for this session. */ }
}

export function OnboardingTour() {
  const { user, role, loading } = useAuth()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [stepIndex, setStepIndex] = useState(0)
  const memberRole = role && role in memberSteps ? role as keyof typeof memberSteps : null
  const storageKey = user && memberRole ? `dukasure-onboarding-tour-v1:${user.uid}:${memberRole}` : ''
  const steps = memberRole ? memberSteps[memberRole] : []
  const step = steps[stepIndex]

  useEffect(() => {
    if (loading || !user || !memberRole) return
    setStepIndex(0)
    setOpen(!readComplete(`dukasure-onboarding-tour-v1:${user.uid}:${memberRole}`))
  }, [loading, memberRole, user])

  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') finish() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open, storageKey])

  function finish() {
    if (storageKey) saveComplete(storageKey)
    setOpen(false)
    setStepIndex(0)
  }

  function restart() {
    setStepIndex(0)
    setOpen(true)
  }

  if (!user || !memberRole || loading) return null

  return <>
    {!location.pathname.startsWith('/sign-in') ? <button
      type="button"
      onClick={restart}
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] left-4 z-40 inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-[var(--glass-surface)] px-3 text-sm font-semibold text-primary shadow-card backdrop-blur-[12px] transition hover:-translate-y-0.5 hover:shadow-lg lg:bottom-6"
      aria-label="Open the DukaSure guide"
    ><CircleHelp size={18} aria-hidden="true" /><span>Guide</span></button> : null}

    {open && step ? <div className="fixed inset-0 z-[80] flex items-end justify-center bg-overlay/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) finish() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="onboarding-tour-title" className="glass-panel w-full max-w-lg rounded-t-3xl border border-line bg-surface p-5 shadow-2xl sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">DukaSure quick tour · {stepIndex + 1} of {steps.length}</p>
            <h2 id="onboarding-tour-title" className="mt-2 font-display text-2xl font-bold">{step.title}</h2>
          </div>
          <button type="button" onClick={finish} aria-label="Close tour" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-[var(--glass-control)]"><X size={19} /></button>
        </div>
        <div className="mt-5 flex gap-1.5" aria-hidden="true">{steps.map((item, index) => <span key={item.title} className={`h-1.5 flex-1 rounded-full ${index <= stepIndex ? 'bg-brand' : 'bg-line'}`} />)}</div>
        <p className="mt-5 text-sm leading-6 text-muted">{step.body}</p>
        <Link to={step.to} onClick={finish} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-4 font-semibold text-on-brand shadow-card transition hover:-translate-y-0.5 hover:shadow-lg">
          {step.action}<ArrowRight size={17} aria-hidden="true" />
        </Link>
        <div className="mt-4 flex items-center justify-between gap-3">
          <button type="button" onClick={finish} className="min-h-11 px-2 text-sm font-medium text-muted">Skip tour</button>
          <div className="flex gap-2">
            <button type="button" onClick={() => setStepIndex((index) => Math.max(0, index - 1))} disabled={stepIndex === 0} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-[var(--glass-control)] disabled:opacity-40" aria-label="Previous step"><ChevronLeft size={19} /></button>
            {stepIndex < steps.length - 1 ? <button type="button" onClick={() => setStepIndex((index) => index + 1)} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-[var(--glass-control)]" aria-label="Next step"><ChevronRight size={19} /></button> : <button type="button" onClick={finish} className="grid h-11 w-11 place-items-center rounded-full bg-brand text-on-brand" aria-label="Finish tour"><Check size={19} /></button>}
          </div>
        </div>
      </section>
    </div> : null}
  </>
}
