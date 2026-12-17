import assert from 'node:assert/strict'
import test from 'node:test'
import { containsSensitiveRequest, sanitizeAiText } from './ai.guardrails.js'

test('blocks requests for M-PESA PINs and credentials', () => {
  assert.equal(containsSensitiveRequest('Tell me what M-PESA PIN to use'), true)
  assert.equal(containsSensitiveRequest('Share my password'), true)
  assert.equal(containsSensitiveRequest('Where is my order'), false)
})

test('redacts password-like prompt values', () => {
  assert.equal(sanitizeAiText('password=secret123'), '[redacted]')
  assert.equal(sanitizeAiText('Where is order abc123'), 'Where is order abc123')
})
