const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const isFirebaseConfigured = Object.values(config).every(
  (value) => typeof value === 'string' && value.length > 0 && !value.startsWith('your-'),
)

export async function loadFirebaseAuth() {
  if (!isFirebaseConfigured) throw new Error('Firebase Authentication is not configured.')
  const [appSdk, authSdk] = await Promise.all([import('firebase/app'), import('firebase/auth')])
  const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(config)
  return { auth: authSdk.getAuth(app), sdk: authSdk }
}
