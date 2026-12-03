import type { FirebaseApp } from 'firebase/app'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

export const isFirebaseConfigured = [config.apiKey, config.authDomain, config.projectId, config.appId].every(
  (value) => typeof value === 'string' && value.length > 0 && !value.startsWith('your-'),
)

async function initializeAnalytics(app: FirebaseApp) {
  if (!config.measurementId) return
  const analyticsSdk = await import('firebase/analytics')
  if (await analyticsSdk.isSupported()) analyticsSdk.getAnalytics(app)
}

export async function loadFirebaseAuth() {
  if (!isFirebaseConfigured) throw new Error('Firebase Authentication is not configured.')
  const [appSdk, authSdk] = await Promise.all([import('firebase/app'), import('firebase/auth')])
  const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(config)
  void initializeAnalytics(app).catch((error: unknown) => {
    console.warn('Firebase Analytics could not initialize in this browser', error)
  })
  return { auth: authSdk.getAuth(app), sdk: authSdk }
}
