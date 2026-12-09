import { app } from './app.js'
import { config } from './config.js'
import { runMigrations } from './db/migrate.js'

await runMigrations()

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
