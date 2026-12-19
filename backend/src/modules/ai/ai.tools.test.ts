import assert from 'node:assert/strict'
import test from 'node:test'
import { AI_TOOL_DEFINITIONS, executeAiTool } from './ai.tools.js'

test('all advertised Cohere tools have a required argument for strict tool mode', () => {
  for (const tool of AI_TOOL_DEFINITIONS) {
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

  for (const tool of AI_TOOL_DEFINITIONS) {
    if (tool.type === 'function') inspectSchema(tool.function?.parameters, tool.function?.name ?? 'tool')
  }
})

test('AI tool allowlist contains no order or financial mutation tools', () => {
  const names = AI_TOOL_DEFINITIONS
    .filter((tool) => tool.type === 'function')
    .map((tool) => tool.function!.name)

  assert.ok(names.includes('get_payment_status'))
  assert.ok(names.includes('get_order_status'))
  assert.ok(!names.some((name) => /refund|payout|release|resolve|create_order|cancel_order|dispute/i.test(name)))
  assert.ok(!names.includes('create_support_ticket'))
})

test('malformed arguments are rejected before private data lookup', async () => {
  await assert.rejects(
    executeAiTool('get_my_orders', '{}', undefined),
    /Invalid arguments for get_my_orders/,
  )
})
