import { must, applyEvent, createOrder, type Address, type OrderRecord } from '@/domain/orderState'

const address: Address = {
  name: 'Jane Achieng',
  phone: '0712345678',
  area: 'Kilimani',
  line: 'Argwings Kodhek Road',
  city: 'Nairobi',
}

export function buildSeedOrders(): OrderRecord[] {
  let active = createOrder({
    id: 'DS-18420',
    lines: [{ productId: 'headphones', quantity: 1, unitKes: 3800 }],
    amountKes: 3950,
    deliveryKes: 150,
    mpesaPhone: '0712345678',
    address,
    createdAt: '2026-12-02T06:00:00.000Z',
  })
  active = must(applyEvent(active, { type: 'payment_callback', success: true, callbackId: 'cb-18420' }, '2026-12-02T06:02:00.000Z'))
  active = must(applyEvent(active, { type: 'start_preparing' }, '2026-12-02T07:10:00.000Z'))
  active = must(applyEvent(active, { type: 'dispatch', otp: '4821' }, '2026-12-03T05:40:00.000Z'))

  let previous = createOrder({
    id: 'DS-17902',
    lines: [{ productId: 'speaker', quantity: 1, unitKes: 3100 }],
    amountKes: 3250,
    deliveryKes: 150,
    mpesaPhone: '0712345678',
    address,
    createdAt: '2026-11-18T08:00:00.000Z',
  })
  previous = must(applyEvent(previous, { type: 'payment_callback', success: true, callbackId: 'cb-17902' }, '2026-11-18T08:03:00.000Z'))
  previous = must(applyEvent(previous, { type: 'start_preparing' }, '2026-11-18T09:00:00.000Z'))
  previous = must(applyEvent(previous, { type: 'dispatch', otp: '1933' }, '2026-11-19T07:00:00.000Z'))
  previous = must(applyEvent(previous, { type: 'confirm_handover', otp: '1933' }, '2026-11-19T11:00:00.000Z'))
  previous = must(applyEvent(previous, { type: 'release', source: 'buyer' }, '2026-11-19T11:12:00.000Z'))

  return [active, previous]
}
