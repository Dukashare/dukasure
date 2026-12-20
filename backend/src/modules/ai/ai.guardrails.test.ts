import assert from 'node:assert/strict'
import test from 'node:test'
import { AI_SENSITIVE_MESSAGE_PLACEHOLDER, containsSensitiveRequest, isExplicitSupportRequest, sanitizeAiMessageForStorage, sanitizeAiText } from './ai.guardrails.js'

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

test('support ticket tools require an explicit support request', () => {
  assert.equal(isExplicitSupportRequest('Create a support ticket for this payment'), true)
  assert.equal(isExplicitSupportRequest('Nifungulie tiketi tafadhali'), true)
  assert.equal(isExplicitSupportRequest('How can I contact support?'), true)
  assert.equal(isExplicitSupportRequest('Open a dispute for this order'), false)
  assert.equal(isExplicitSupportRequest('How does escrow work?'), false)
})
