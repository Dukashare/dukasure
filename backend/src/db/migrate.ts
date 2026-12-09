import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { pool } from './pool.js'

const migrationsDirectory = fileURLToPath(new URL('./migrations/', import.meta.url))
const migrationPattern = /^\d{3}_[a-z0-9_]+\.sql$/

export async function runMigrations() {
  await pool.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'schema_migrations'
      ) THEN
        CREATE TABLE schema_migrations (
          name text PRIMARY KEY,
          applied_at timestamptz NOT NULL DEFAULT now()
        );
      END IF;
    END $$;
  `)

  const files = (await readdir(migrationsDirectory))
    .filter((name) => migrationPattern.test(name))
    .sort()

  for (const name of files) {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query('SELECT pg_advisory_xact_lock($1)', [72411934])
      const applied = await client.query('SELECT 1 FROM schema_migrations WHERE name = $1', [name])
      if (applied.rowCount) {
        await client.query('COMMIT')
        continue
      }

      const sql = await readFile(new URL(`./migrations/${name}`, import.meta.url), 'utf8')
      await client.query(sql)
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name])
      await client.query('COMMIT')
      console.info(`Applied migration ${name}`)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }
}

async function migrate() {
  await runMigrations()
}

void migrate()
  .catch((error: unknown) => {
    console.error('Database migration failed', error)
    process.exitCode = 1
  })
  .finally(() => pool.end())
