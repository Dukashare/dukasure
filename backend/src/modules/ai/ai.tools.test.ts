import assert from 'node:assert/strict'
import test from 'node:test'
import type { ApiUser } from '../../auth/requireUser.js'
import { pool } from '../../db/pool.js'
import {
  BUYER_AI_TOOL_DEFINITIONS,
  PUBLIC_AI_TOOL_DEFINITIONS,
  VENDOR_AI_TOOL_DEFINITIONS,
  canUseAiTool,
  executeAiTool,
  getAiToolsForUser,
} from './ai.tools.js'

const userForRole = (role: ApiUser['role']): ApiUser => ({
  id: '00000000-0000-4000-8000-000000000001',
  firebaseUid: 'firebase-user',
  email: null,
  displayName: null,
  role,
})

const allToolDefinitions = [
  ...PUBLIC_AI_TOOL_DEFINITIONS,
  ...BUYER_AI_TOOL_DEFINITIONS,
  ...VENDOR_AI_TOOL_DEFINITIONS,
]

async function withPoolQueryStub<T>(
  handler: (sql: string, values: unknown[]) => { rows: unknown[]; rowCount: number },
  run: () => Promise<T>,
) {
  const originalDescriptor = Object.getOwnPropertyDescriptor(pool, 'query')
  Object.defineProperty(pool, 'query', {
    configurable: true,
    value: async (sql: string, values: unknown[] = []) => handler(sql, values),
  })
  try {
    return await run()
  } finally {
    if (originalDescriptor) Object.defineProperty(pool, 'query', originalDescriptor)
    else Reflect.deleteProperty(pool, 'query')
  }
}

test('all advertised Cohere tools have a required argument for strict tool mode', () => {
  for (const tool of allToolDefinitions) {
    assert.equal(tool.type, 'function')
    const functionDefinition = tool.function
    assert.ok(functionDefinition)
    const required = (functionDefinition.parameters as { required?: unknown[] }).required
    assert.ok(required?.length, `${functionDefinition.name} must define a required argument`)
  }
})

test('strict tool schemas omit Cohere-unsupported constraints', () => {
  const unsupportedKeywords = new Set(['minimum', 'maximum', 'minItems', 'maxItems'])
  const inspectSchema = (value: unknown, path: string): void => {
    if (!value || typeof value !== 'object') return
    for (const [key, nestedValue] of Object.entries(value)) {
      assert.ok(!unsupportedKeywords.has(key), `${path}.${key} is unsupported in strict tool schemas`)
      inspectSchema(nestedValue, `${path}.${key}`)
    }
  }

  for (const tool of allToolDefinitions) {
    if (tool.type === 'function') inspectSchema(tool.function?.parameters, tool.function?.name ?? 'tool')
  }
})

test('tool definitions are limited by the authenticated role', () => {
  const names = (tools: typeof allToolDefinitions) => tools
    .filter((tool) => tool.type === 'function')
    .map((tool) => tool.function!.name)

  const guestTools = names(getAiToolsForUser(undefined))
  const buyerTools = names(getAiToolsForUser(userForRole('buyer')))
  const buyerSupportTools = names(getAiToolsForUser(userForRole('buyer'), true))
  const vendorTools = names(getAiToolsForUser(userForRole('vendor')))
  const vendorSupportTools = names(getAiToolsForUser(userForRole('vendor'), true))
  const operationsTools = names(getAiToolsForUser(userForRole('operations')))

  assert.ok(guestTools.includes('search_products'))
  assert.ok(!guestTools.includes('get_my_orders'))
  assert.ok(!guestTools.includes('create_support_ticket'))
  assert.ok(buyerTools.includes('get_my_orders'))
  assert.ok(!buyerTools.includes('get_vendor_earnings'))
  assert.ok(buyerSupportTools.includes('create_support_ticket'))
  assert.ok(vendorTools.includes('get_vendor_earnings'))
  assert.ok(!vendorTools.includes('get_my_orders'))
  assert.ok(vendorSupportTools.includes('create_support_ticket'))
  assert.deepEqual(operationsTools, [])
})

test('no AI role can execute financial or administrative mutations', () => {
  for (const role of ['buyer', 'vendor', 'operations'] as const) {
    const user = userForRole(role)
    assert.equal(canUseAiTool('initiate_refund', user, true), false)
    assert.equal(canUseAiTool('release_escrow', user, true), false)
    assert.equal(canUseAiTool('approve_vendor', user, true), false)
    assert.equal(canUseAiTool('get_order_status', user), role === 'buyer')
    assert.equal(canUseAiTool('search_products', user), role !== 'operations')
  }
  assert.equal(canUseAiTool('run_sql', undefined), false)
  assert.equal(canUseAiTool('fetch_url', undefined), false)
})

test('support ticket creation requires explicit user intent and an authorized role', async () => {
  assert.equal(canUseAiTool('create_support_ticket', userForRole('buyer')), false)
  assert.equal(canUseAiTool('create_support_ticket', userForRole('buyer'), true), true)
  assert.equal(canUseAiTool('create_support_ticket', userForRole('operations'), true), false)
  await assert.rejects(
    executeAiTool('get_my_orders', '{"scope":"own"}', userForRole('vendor')),
    /not authorized/,
  )
})

test('malformed tool arguments are rejected before database lookup', async () => {
  await assert.rejects(
    executeAiTool('compare_products', '{"productIds":[]}', undefined),
    /Invalid arguments for compare_products/,
  )
})

test('buyer order lookup is scoped to the authenticated buyer, not a model-supplied identity', async () => {
  const user = userForRole('buyer')
  const orderId = '00000000-0000-4000-8000-000000000099'
  let executedSql = ''
  let executedValues: unknown[] = []

  const result = await withPoolQueryStub((sql, values) => {
    executedSql = sql
    executedValues = values
    return { rows: [], rowCount: 0 }
  }, () => executeAiTool('get_order_status', JSON.stringify({ orderId }), user))

  assert.match(executedSql, /WHERE id = \$1 AND buyer_id = \$2/)
  assert.match(executedSql, /delivery_confirmed_at AS "deliveryConfirmedAt"/)
  assert.deepEqual(executedValues, [orderId, user.id])
  assert.deepEqual(result, { authorized: false, message: 'That order was not found in your account.' })
})

test('product discovery and comparison use only approved listings from verified vendors', async () => {
  const productId = '00000000-0000-4000-8000-000000000099'
  const product = { id: productId, name: { en: 'Tablet' }, priceKes: 25000, stock: 3 }
  const search = await withPoolQueryStub((sql, values) => {
    assert.match(sql, /p\.status = 'approved' AND v\.status = 'verified'/)
    assert.deepEqual(values, [null, null, null, null, 'tablet', 5])
    return { rows: [product], rowCount: 1 }
  }, () => executeAiTool('search_products', '{"query":"tablet","limit":5}', undefined))

  assert.deepEqual(search, { products: [product] })

  const comparison = await withPoolQueryStub((sql, values) => {
    assert.match(sql, /p\.id = ANY\(\$1::uuid\[\]\)/)
    assert.match(sql, /p\.status = 'approved' AND v\.status = 'verified'/)
    assert.deepEqual(values, [[productId]])
    return { rows: [product], rowCount: 1 }
  }, () => executeAiTool('compare_products', JSON.stringify({ productIds: [productId] }), undefined))

  assert.deepEqual(comparison, { products: [product] })
})

test('missing product records return unavailable rather than fabricated details', async () => {
  const productId = '00000000-0000-4000-8000-000000000099'
  const result = await withPoolQueryStub(() => ({ rows: [], rowCount: 0 }), () =>
    executeAiTool('get_product_details', JSON.stringify({ productId }), undefined))

  assert.deepEqual(result, {
    product: null,
    message: 'No approved verified product was found for that identifier.',
  })
})

test('vendor earnings lookup is scoped to the authenticated vendor owner', async () => {
  const user = userForRole('vendor')
  let executedSql = ''
  let executedValues: unknown[] = []

  await withPoolQueryStub((sql, values) => {
    executedSql = sql
    executedValues = values
    return { rows: [{ heldKes: 0, frozenKes: 0, releasedKes: 0, refundedKes: 0 }], rowCount: 1 }
  }, () => executeAiTool('get_vendor_earnings', '{"scope":"own"}', user))

  assert.match(executedSql, /WHERE v\.owner_user_id = \$1/)
  assert.deepEqual(executedValues, [user.id])
})
