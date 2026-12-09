import { app } from './app.js'
import { config } from './config.js'
import { runMigrations } from './db/migrate.js'
import { firebaseAuth } from './auth/firebase.js'

await runMigrations()

// Validate Firebase Admin credentials early so misconfiguration fails fast.
try {
  firebaseAuth()
} catch (error) {
  console.error('Firebase Admin initialization failed', error)
  process.exitCode = 1
  throw error
}

const server = app.listen(config.PORT, () => {
  console.info(`Dukasure API listening on port ${config.PORT}`)
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close((error) => {
      if (error) {
        console.error('API shutdown failed', error)
        process.exitCode = 1
      }
    })
  })
}
