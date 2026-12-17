import pg from 'pg'
import { config } from '../config.js'

export const pool = new pg.Pool({
  connectionString: config.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
})

pool.on('error', (error) => {
  const errorCode = 'code' in error && typeof error.code === 'string' ? error.code : undefined
  console.error(JSON.stringify({ event: 'postgres_pool_error', errorName: error.name, errorCode }))
})
