import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { config } from '../config.js'

export function firebaseAuth() {
  if (config.FIREBASE_SERVICE_ACCOUNT_JSON) {
    let parsed: unknown
    try {
      parsed = JSON.parse(config.FIREBASE_SERVICE_ACCOUNT_JSON)
    } catch {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON')
    }
    if (
      typeof parsed !== 'object' || parsed === null ||
      !('type' in parsed) || !('project_id' in parsed) ||
      !('private_key' in parsed) || !('client_email' in parsed)
    ) {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is missing required fields (type, project_id, private_key, client_email)')
    }
    const app = getApps()[0] ?? initializeApp({
      credential: cert(parsed as Parameters<typeof cert>[0]),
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
