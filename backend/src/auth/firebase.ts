import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { config } from '../config.js'

function firebaseAuth() {
  const app = getApps()[0] ?? initializeApp({
    credential: applicationDefault(),
    projectId: config.FIREBASE_PROJECT_ID,
  })
  return getAuth(app)
}

export async function verifyFirebaseToken(token: string) {
  return firebaseAuth().verifyIdToken(token, true)
}
