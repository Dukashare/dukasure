import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { config } from '../config.js'

function firebaseAuth() {
  const serviceAccount = config.FIREBASE_SERVICE_ACCOUNT_JSON
    ? cert(JSON.parse(config.FIREBASE_SERVICE_ACCOUNT_JSON))
    : applicationDefault()
  const app = getApps()[0] ?? initializeApp({
    credential: serviceAccount,
    projectId: config.FIREBASE_PROJECT_ID,
  })
  return getAuth(app)
}

export async function verifyFirebaseToken(token: string) {
  return firebaseAuth().verifyIdToken(token, true)
}
