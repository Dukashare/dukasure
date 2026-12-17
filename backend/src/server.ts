import { app } from './app.js'
import { config } from './config.js'
import { pool } from './db/pool.js'
import { firebaseAuth } from './auth/firebase.js'

// Validate Firebase Admin credentials early so misconfiguration fails fast.
try {
  firebaseAuth()
} catch (error) {
  console.error(JSON.stringify({ event: 'firebase_admin_initialization_failed' }))
  process.exitCode = 1
  throw error
}

const server = app.listen(config.PORT, () => {
  console.info(`Dukasure API listening on port ${config.PORT}`)
})

let shuttingDown = false
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    if (shuttingDown) return
    shuttingDown = true
    const forceExit = setTimeout(() => process.exit(1), 10_000)
    forceExit.unref()
    server.close((error) => {
      if (error) {
        console.error(JSON.stringify({ event: 'api_shutdown_failed', signal }))
        process.exitCode = 1
      }
      void pool.end().finally(() => {
        clearTimeout(forceExit)
        if (error) process.exitCode = 1
      })
    })
  })
}
