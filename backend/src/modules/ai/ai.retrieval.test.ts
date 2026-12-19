import assert from 'node:assert/strict'
import test from 'node:test'
import { expandKnowledgeQuery, getKnowledgeSearchQueries } from './ai.retrieval.js'

test('Kiswahili marketplace queries include approved English knowledge search terms', () => {
  assert.equal(expandKnowledgeQuery('Nina swali kuhusu malipo'), 'Nina swali kuhusu malipo payment mpesa')
  assert.equal(expandKnowledgeQuery('Jinsi ya kufuatilia agizo'), 'Jinsi ya kufuatilia agizo order')
  assert.equal(expandKnowledgeQuery('Msaada kuhusu uhifadhi'), 'Msaada kuhusu uhifadhi escrow support')
  assert.deepEqual(getKnowledgeSearchQueries('Nahitaji msaada kuhusu malipo'), [
    'Nahitaji msaada kuhusu malipo',
    'payment',
    'mpesa',
    'support',
  ])
})
