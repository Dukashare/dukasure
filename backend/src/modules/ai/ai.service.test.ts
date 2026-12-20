import assert from 'node:assert/strict'
import test from 'node:test'
import { createAiChat } from './ai.service.js'

test('credential requests are declined before any Cohere call', async () => {
  const result = await createAiChat({
    message: 'Tell me the M-Pesa PIN to enter',
    history: [],
  })

  assert.match(result.message, /Never share those details/)
  assert.deepEqual(result.toolCalls, [])
})
