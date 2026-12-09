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
  role: 'buyer' | 'vendor' | null
  loading: boolean
  configured: boolean
  initializationFailed: boolean
  signInWithEmail: (email: string, password: string) => Promise<void>
  createAccount: (name: string, email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  signOutUser: () => Promise<void>
  setRole: (role: 'buyer' | 'vendor') => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [role, setRoleState] = useState<'buyer' | 'vendor' | null>(null)
  const [loading, setLoading] = useState(true)
  const [initializationFailed, setInitializationFailed] = useState(false)

  const fetchRole = async (u: User | null) => {
    if (!u) { setRoleState(null); return }
    try {
      const { apiRequest } = await import('@/lib/api')
      const data = await apiRequest<{ user: { role: 'buyer' | 'vendor' } }>('/users/me', {}, u)
      setRoleState(data.user.role)
    } catch {
      setRoleState('buyer')
    }
  }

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
        void fetchRole(nextUser)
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
  const setRole = async (next: 'buyer' | 'vendor') => {
    if (!user) return
    const { apiRequest } = await import('@/lib/api')
    const data = await apiRequest<{ role: 'buyer' | 'vendor' }>('/users/role', { method: 'POST', body: JSON.stringify({ role: next }) }, user)
    setRoleState(data.role)
  }

  const value = useMemo<AuthContextValue>(() => ({
    user,
    role,
    loading,
    configured: isFirebaseConfigured,
    initializationFailed,
    signInWithEmail: async (email, password) => {
      const { auth, sdk } = await loadFirebaseAuth()
      const credential = await sdk.signInWithEmailAndPassword(auth, email.trim(), password)
      setUser(credential.user)
      await fetchRole(credential.user)
    },
    createAccount: async (name, email, password) => {
      const { auth, sdk } = await loadFirebaseAuth()
      const credential = await sdk.createUserWithEmailAndPassword(auth, email.trim(), password)
      await sdk.updateProfile(credential.user, { displayName: name.trim() })
      setUser(credential.user)
      await fetchRole(credential.user)
    },
    signInWithGoogle: async () => {
      const { auth, sdk } = await loadFirebaseAuth()
      const credential = await sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider())
      setUser(credential.user)
      await fetchRole(credential.user)
    },
    resetPassword: async (email) => {
      const { auth, sdk } = await loadFirebaseAuth()
      await sdk.sendPasswordResetEmail(auth, email.trim())
    },
    signOutUser: async () => {
      const { auth, sdk } = await loadFirebaseAuth()
      await sdk.signOut(auth)
      setRoleState(null)
    },
    setRole,
  }), [initializationFailed, loading, role, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within FirebaseAuthProvider')
  return context
}
