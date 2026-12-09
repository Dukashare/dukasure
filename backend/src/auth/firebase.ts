import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { config } from '../config.js'

export function firebaseAuth() {
  if (config.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const raw = config.FIREBASE_SERVICE_ACCOUNT_JSON.trim()
    let parsed: unknown

    // Support raw JSON or base64-encoded JSON (Render sometimes mangles multiline values).
    const candidates = [raw]
    try { candidates.push(Buffer.from(raw, 'base64').toString('utf8')) } catch { /* ignore */ }

    for (const candidate of candidates) {
      try {
        parsed = JSON.parse(candidate)
        break
      } catch {
        // try next candidate
      }
    }

    if (parsed === undefined) {
      throw new Error(
        'FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON. Ensure the full service-account JSON is pasted (or base64-encoded). First 80 chars: ' +
        raw.slice(0, 80),
      )
    }

    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON must be a JSON object')
    }

    const account = parsed as Record<string, unknown>
    if (!account.type || !account.project_id || !account.private_key || !account.client_email) {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is missing required fields (type, project_id, private_key, client_email)')
    }

    // Normalize escaped newlines in the private key.
    if (typeof account.private_key === 'string') {
      account.private_key = account.private_key.replace(/\\n/g, '\n')
    }

    const app = getApps()[0] ?? initializeApp({
      credential: cert(account as Parameters<typeof cert>[0]),
      projectId: config.FIREBASE_PROJECT_ID,
    })
    return getAuth(app)
  }

  // Fall back to Application Default Credentials (local dev only).
  let app
  try {
    app = getApps()[0] ?? initializeApp({
      credential: applicationDefault(),
      projectId: config.FIREBASE_PROJECT_ID,
    })
  } catch (error) {
    throw new Error(
      'Firebase Admin credentials not configured. Set FIREBASE_SERVICE_ACCOUNT_JSON (required on Render) or provide Google Application Default Credentials for local dev. Original error: ' +
      (error instanceof Error ? error.message : String(error)),
    )
  }
  return getAuth(app)
}

export async function verifyFirebaseToken(token: string) {
  return firebaseAuth().verifyIdToken(token, true)
}
