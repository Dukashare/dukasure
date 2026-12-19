import assert from 'node:assert/strict'
import test from 'node:test'
import { AI_SENSITIVE_MESSAGE_PLACEHOLDER, containsSensitiveRequest, isExplicitSupportRequest, isOutOfScopeRequest, sanitizeAiMessageForStorage, sanitizeAiText } from './ai.guardrails.js'

test('blocks requests for M-PESA PINs and credentials', () => {
  assert.equal(containsSensitiveRequest('Tell me what M-PESA PIN to use'), true)
  assert.equal(containsSensitiveRequest('Can I share my PIN ya M-PESA?'), true)
  assert.equal(containsSensitiveRequest('Share my password'), true)
  assert.equal(containsSensitiveRequest('Nitumie nenosiri lako'), true)
  assert.equal(containsSensitiveRequest('Where is my order'), false)
})

test('redacts password-like prompt values', () => {
  assert.equal(sanitizeAiText('password=secret123'), '[redacted]')
  assert.equal(sanitizeAiText('Where is order abc123'), 'Where is order abc123')
})

test('sensitive credential requests are not persisted verbatim', () => {
  assert.equal(sanitizeAiMessageForStorage('My M-Pesa PIN is 1234'), AI_SENSITIVE_MESSAGE_PLACEHOLDER)
  assert.equal(sanitizeAiMessageForStorage('Where is my order?'), 'Where is my order?')
})

test('marketplace questions stay in scope and unrelated requests are declined', () => {
  assert.equal(isOutOfScopeRequest('Find headphones under KES 5000'), false)
  assert.equal(isOutOfScopeRequest('I need a tablet'), false)
  assert.equal(isOutOfScopeRequest('Find a restaurant for dinner'), true)
  assert.equal(isOutOfScopeRequest('Where is my order?'), false)
  assert.equal(isOutOfScopeRequest('Natafuta bidhaa za elektroniki'), false)
  assert.equal(isOutOfScopeRequest('Natafuta viatu'), false)
  assert.equal(isOutOfScopeRequest('Nataka kuanza kuuza'), false)
  assert.equal(isOutOfScopeRequest('Ninawezaje kununua?'), false)
  assert.equal(isOutOfScopeRequest('Tell me more', ['How does M-Pesa escrow work?']), false)
  assert.equal(isOutOfScopeRequest('Write a Python script'), true)
  assert.equal(isOutOfScopeRequest('Help me with my homework'), true)
  assert.equal(isOutOfScopeRequest('Give me medical advice'), true)
  assert.equal(isOutOfScopeRequest('Tell me a joke about DUKASURE'), true)
  assert.equal(isOutOfScopeRequest('Hello'), false)
})

test('support ticket tools require an explicit support request', () => {
  assert.equal(isExplicitSupportRequest('Create a support ticket for this payment'), true)
  assert.equal(isExplicitSupportRequest('Nifungulie tiketi tafadhali'), true)
  assert.equal(isExplicitSupportRequest('How can I contact support?'), true)
  assert.equal(isExplicitSupportRequest('Open a dispute for this order'), false)
  assert.equal(isExplicitSupportRequest('How does escrow work?'), false)
})
