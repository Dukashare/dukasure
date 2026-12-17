import { runMigrations } from './migrate.js'
import { pool } from './pool.js'

void runMigrations()
  .catch((error: unknown) => {
    const errorName = error instanceof Error ? error.name : 'UnknownError'
    const errorCode = typeof error === 'object' && error !== null && 'code' in error
      && typeof error.code === 'string' ? error.code : undefined
    console.error(JSON.stringify({ event: 'database_migration_failed', errorName, errorCode }))
    process.exitCode = 1
  })
  .finally(() => pool.end())
