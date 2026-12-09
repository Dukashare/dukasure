import { runMigrations } from './migrate.js'
import { pool } from './pool.js'

void runMigrations()
  .catch((error: unknown) => {
    console.error('Database migration failed', error)
    process.exitCode = 1
  })
  .finally(() => pool.end())
