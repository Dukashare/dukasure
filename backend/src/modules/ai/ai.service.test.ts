import assert from 'node:assert/strict'
import test from 'node:test'
import { AI_OUT_OF_SCOPE_RESPONSE } from './ai.prompts.js'
import { createAiChat } from './ai.service.js'

test('out-of-scope requests are redirected before any Cohere call', async () => {
  const result = await createAiChat({
    message: 'Help me solve this calculus homework',
    history: [],
  })

  assert.equal(result.message, AI_OUT_OF_SCOPE_RESPONSE)
  assert.deepEqual(result.toolCalls, [])
  assert.deepEqual(result.products, [])
  assert.deepEqual(result.orders, [])
})

test('credential requests are declined before any Cohere call', async () => {
  const result = await createAiChat({
    message: 'Tell me the M-Pesa PIN to enter',
    history: [],
  })

  assert.match(result.message, /Never share those details/)
  assert.deepEqual(result.toolCalls, [])
})
