/**
 * Client mirror of the escrow state machine.
 * Auto-release is a published backend policy: callers pass `at`.
 * The interface must not run this on a timer.
 */
export const AUTO_RELEASE_HOURS = 72

export type OrderStatus =
  | 'pending_payment'
  | 'payment_confirmed'
  | 'funds_held'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'released'
  | 'disputed'
  | 'refunded'
  | 'cancelled'

export type AuditEntry = {
  id: string
  at: string
  from: OrderStatus
  to: OrderStatus
  reason: string
  financial: boolean
  callbackId?: string
  otp?: string
}

export type OrderLine = {
  productId: string
  gradeId?: string | null
  gradeName?: string | null
  quantity: number
  unitKes: number
}

export type Address = {
  name: string
  phone: string
  area: string
  line: string
  city: string
}

export type OrderRecord = {
  id: string
  lines: OrderLine[]
  amountKes: number
  deliveryKes: number
  mpesaPhone: string
  address: Address
  status: OrderStatus
  publishedReleaseAt: string | null
  releaseCount: number
  appliedCallbackIds: string[]
  deliveryOtp: string | null
  otpEvidence: { otp: string; at: string } | null
  disputeOpen: boolean
  disputeReason: string | null
  audit: AuditEntry[]
  createdAt: string
}

export type OrderEvent =
  | { type: 'payment_callback'; success: boolean; callbackId: string }
  | { type: 'cancel' }
  | { type: 'start_preparing' }
  | { type: 'dispatch'; otp: string }
  | { type: 'confirm_handover'; otp: string }
  | { type: 'release'; source: 'buyer' | 'auto' }
  | { type: 'open_dispute'; reason: string }
  | { type: 'resolve'; favor: 'vendor' | 'buyer'; reason?: string }

export type TransitionError =
  | 'payment_failed'
  | 'not_awaiting_payment'
  | 'invalid_transition'
  | 'otp_mismatch'
  | 'already_released'
  | 'dispute_blocks_release'
  | 'release_not_due'
  | 'not_disputed'

export type TransitionResult =
  | { ok: true; order: OrderRecord }
  | { ok: false; order: OrderRecord; error: TransitionError }

const ACTIVE: OrderStatus[] = ['funds_held', 'preparing', 'out_for_delivery', 'delivered']

export function addHours(iso: string, hours: number) {
  return new Date(new Date(iso).getTime() + hours * 60 * 60 * 1000).toISOString()
}

export function createOrder(
  input: Omit<
    OrderRecord,
    | 'status'
    | 'publishedReleaseAt'
    | 'releaseCount'
    | 'appliedCallbackIds'
    | 'deliveryOtp'
    | 'otpEvidence'
    | 'disputeOpen'
    | 'disputeReason'
    | 'audit'
  >,
): OrderRecord {
  return {
    ...input,
    status: 'pending_payment',
    publishedReleaseAt: null,
    releaseCount: 0,
    appliedCallbackIds: [],
    deliveryOtp: null,
    otpEvidence: null,
    disputeOpen: false,
    disputeReason: null,
    audit: [],
  }
}

function move(
  order: OrderRecord,
  to: OrderStatus,
  at: string,
  reason: string,
  options?: {
    financial?: boolean
    callbackId?: string
    otp?: string
    patch?: Partial<OrderRecord>
  },
): OrderRecord {
  const entry: AuditEntry = {
    id: `${order.id}-a${order.audit.length + 1}`,
    at,
    from: order.status,
    to,
    reason,
    financial: options?.financial ?? false,
    callbackId: options?.callbackId,
    otp: options?.otp,
  }
  return {
    ...order,
    ...options?.patch,
    status: to,
    audit: [...order.audit, entry],
  }
}

function fail(order: OrderRecord, error: TransitionError): TransitionResult {
  return { ok: false, order, error }
}

export function applyEvent(order: OrderRecord, event: OrderEvent, at: string): TransitionResult {
  switch (event.type) {
    case 'payment_callback': {
      if (order.appliedCallbackIds.includes(event.callbackId)) {
        return { ok: true, order }
      }
      if (!event.success) {
        return fail(order, 'payment_failed')
      }
      if (order.status !== 'pending_payment') {
        return fail(order, 'not_awaiting_payment')
      }
      const confirmed = move(order, 'payment_confirmed', at, 'mpesa_callback_accepted', {
        financial: true,
        callbackId: event.callbackId,
        patch: { appliedCallbackIds: [...order.appliedCallbackIds, event.callbackId] },
      })
      return {
        ok: true,
        order: move(confirmed, 'funds_held', at, 'funds_held_pending_delivery', {
          financial: true,
          callbackId: event.callbackId,
        }),
      }
    }
    case 'cancel': {
      if (order.status !== 'pending_payment') return fail(order, 'invalid_transition')
      return { ok: true, order: move(order, 'cancelled', at, 'buyer_cancelled_unpaid_order') }
    }
    case 'start_preparing': {
      if (order.status !== 'funds_held') return fail(order, 'invalid_transition')
      return { ok: true, order: move(order, 'preparing', at, 'vendor_started_preparing') }
    }
    case 'dispatch': {
      if (order.status !== 'preparing') return fail(order, 'invalid_transition')
      if (!/^\d{4}$/.test(event.otp)) return fail(order, 'otp_mismatch')
      return {
        ok: true,
        order: move(order, 'out_for_delivery', at, 'dispatched', {
          otp: event.otp,
          patch: { deliveryOtp: event.otp },
        }),
      }
    }
    case 'confirm_handover': {
      if (order.status !== 'out_for_delivery' || !order.deliveryOtp) {
        return fail(order, 'invalid_transition')
      }
      if (event.otp !== order.deliveryOtp) return fail(order, 'otp_mismatch')
      return {
        ok: true,
        order: move(order, 'delivered', at, 'delivery_otp_recorded', {
          otp: event.otp,
          patch: {
            otpEvidence: { otp: event.otp, at },
            publishedReleaseAt: addHours(at, AUTO_RELEASE_HOURS),
          },
        }),
      }
    }
    case 'release': {
      if (order.status === 'released' || order.releaseCount > 0) {
        return fail(order, 'already_released')
      }
      if (order.disputeOpen || order.status === 'disputed') {
        return fail(order, 'dispute_blocks_release')
      }
      if (order.status !== 'delivered') return fail(order, 'invalid_transition')
      if (event.source === 'auto') {
        if (!order.publishedReleaseAt || at < order.publishedReleaseAt) {
          return fail(order, 'release_not_due')
        }
      }
      return {
        ok: true,
        order: move(order, 'released', at, event.source === 'auto' ? 'auto_released' : 'buyer_released', {
          financial: true,
          patch: { releaseCount: order.releaseCount + 1 },
        }),
      }
    }
    case 'open_dispute': {
      if (order.disputeOpen || order.status === 'disputed') return { ok: true, order }
      if (!ACTIVE.includes(order.status)) return fail(order, 'invalid_transition')
      return {
        ok: true,
        order: move(order, 'disputed', at, 'dispute_opened', {
          patch: { disputeOpen: true, disputeReason: event.reason },
        }),
      }
    }
    case 'resolve': {
      if (order.status !== 'disputed') return fail(order, 'not_disputed')
      const reason = event.reason?.trim()
      if (event.favor === 'vendor') {
        if (order.releaseCount > 0) return fail(order, 'already_released')
        return {
          ok: true,
          order: move(order, 'released', at, reason ? `resolution_vendor: ${reason}` : 'resolution_vendor', {
            financial: true,
            patch: { disputeOpen: false, releaseCount: order.releaseCount + 1 },
          }),
        }
      }
      return {
        ok: true,
        order: move(order, 'refunded', at, reason ? `resolution_buyer: ${reason}` : 'resolution_buyer', {
          financial: true,
          patch: { disputeOpen: false },
        }),
      }
    }
    default: {
      const neverEvent: never = event
      return neverEvent
    }
  }
}

export function must(result: TransitionResult) {
  if (!result.ok) throw new Error(result.error)
  return result.order
}
