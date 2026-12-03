import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { User } from 'firebase/auth'
import { isFirebaseConfigured, loadFirebaseAuth } from '@/lib/firebase'

type AuthContextValue = {
  user: User | null
  loading: boolean
  configured: boolean
  initializationFailed: boolean
  signInWithEmail: (email: string, password: string) => Promise<void>
  createAccount: (name: string, email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  signOutUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [initializationFailed, setInitializationFailed] = useState(false)

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false)
      return
    }
    let cancelled = false
    let unsubscribe: (() => void) | undefined
    void loadFirebaseAuth().then(({ auth, sdk }) => {
      if (cancelled) return
      unsubscribe = sdk.onAuthStateChanged(auth, (nextUser) => {
        setUser(nextUser)
        setLoading(false)
      })
    }).catch(() => {
      if (cancelled) return
      setInitializationFailed(true)
      setLoading(false)
    })
    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    configured: isFirebaseConfigured,
    initializationFailed,
    signInWithEmail: async (email, password) => {
      const { auth, sdk } = await loadFirebaseAuth()
      const credential = await sdk.signInWithEmailAndPassword(auth, email.trim(), password)
      setUser(credential.user)
    },
    createAccount: async (name, email, password) => {
      const { auth, sdk } = await loadFirebaseAuth()
      const credential = await sdk.createUserWithEmailAndPassword(auth, email.trim(), password)
      await sdk.updateProfile(credential.user, { displayName: name.trim() })
      setUser(credential.user)
    },
    signInWithGoogle: async () => {
      const { auth, sdk } = await loadFirebaseAuth()
      const credential = await sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider())
      setUser(credential.user)
    },
    resetPassword: async (email) => {
      const { auth, sdk } = await loadFirebaseAuth()
      await sdk.sendPasswordResetEmail(auth, email.trim())
    },
    signOutUser: async () => {
      const { auth, sdk } = await loadFirebaseAuth()
      await sdk.signOut(auth)
    },
  }), [initializationFailed, loading, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within FirebaseAuthProvider')
  return context
}
