import assert from 'node:assert/strict'
import { once } from 'node:events'
import express from 'express'
import test from 'node:test'
import { config } from '../../config.js'
import { pool } from '../../db/pool.js'
import { aiRouter } from './ai.routes.js'

test('provider configuration failures return 503 without leaking provider details', async () => {
  const originalConnect = Object.getOwnPropertyDescriptor(pool, 'connect')
  const originalApiKey = config.COHERE_API_KEY
  const conversationId = '00000000-0000-4000-8000-000000000099'
  let userMessagePersisted = false
  let clientReleased = false
  const client = {
    async query(sql: string) {
      if (sql.includes('INSERT INTO ai_conversations')) {
        return { rows: [{ id: conversationId }], rowCount: 1 }
      }
      if (sql.includes("INSERT INTO ai_messages (conversation_id, role, content)")) {
        userMessagePersisted = true
      }
      if (sql.includes('SELECT role, content FROM ai_messages')) {
        return { rows: [], rowCount: 0 }
      }
      return { rows: [], rowCount: 1 }
    },
    release() {
      clientReleased = true
    },
  }

  Object.defineProperty(pool, 'connect', {
    configurable: true,
    value: async () => client,
  })
  config.COHERE_API_KEY = undefined

  const app = express()
  app.use(express.json())
  app.use('/api/v1/ai', aiRouter)
  const server = app.listen(0)

  try {
    await once(server, 'listening')
    const address = server.address()
    assert.ok(address && typeof address !== 'string')
    const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/ai/chat`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-ai-guest-id': 'guest-session-test',
      },
      body: JSON.stringify({ message: 'Find headphones' }),
    })

    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), {
      error: 'DUKASURE AI is temporarily unavailable. Your message is saved; please retry shortly or contact support.',
    })
    assert.equal(userMessagePersisted, true)
    assert.equal(clientReleased, true)
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve())
    })
    if (originalConnect) Object.defineProperty(pool, 'connect', originalConnect)
    else Reflect.deleteProperty(pool, 'connect')
    config.COHERE_API_KEY = originalApiKey
  }
})
