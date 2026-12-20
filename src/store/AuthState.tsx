import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { User } from 'firebase/auth'
import { isFirebaseConfigured, loadFirebaseAuth } from '@/lib/firebase'

type UserRole = 'buyer' | 'vendor' | 'operations'

type AuthContextValue = {
  user: User | null
  role: UserRole | null
  loading: boolean
  roleLoadFailed: boolean
  configured: boolean
  initializationFailed: boolean
  retryRoleLoad: () => Promise<void>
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
  const [role, setRoleState] = useState<UserRole | null>(null)
  const [loading, setLoading] = useState(true)
  const [roleLoadFailed, setRoleLoadFailed] = useState(false)
  const [initializationFailed, setInitializationFailed] = useState(false)
  const authGeneration = useRef(0)

  const fetchRole = async (u: User) => {
    const { apiRequest } = await import('@/lib/api')
    const data = await apiRequest<{ user: { role: UserRole } }>('/users/me', {}, u)
    return data.user.role
  }

  const retryRoleLoad = async () => {
    if (!user) return
    const generation = ++authGeneration.current
    setLoading(true)
    setRoleLoadFailed(false)
    try {
      const nextRole = await fetchRole(user)
      if (generation === authGeneration.current) setRoleState(nextRole)
    } catch {
      if (generation === authGeneration.current) {
        setRoleState(null)
        setRoleLoadFailed(true)
      }
    } finally {
      if (generation === authGeneration.current) setLoading(false)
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
        const generation = ++authGeneration.current
        setUser(nextUser)
        setRoleState(null)
        setRoleLoadFailed(false)
        if (!nextUser) {
          setLoading(false)
          return
        }
        setLoading(true)
        void fetchRole(nextUser).then((nextRole) => {
          if (generation === authGeneration.current) setRoleState(nextRole)
        }).catch(() => {
          if (generation === authGeneration.current) {
            setRoleState(null)
            setRoleLoadFailed(true)
          }
        }).finally(() => {
          if (generation === authGeneration.current) setLoading(false)
        })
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
    const { auth } = await loadFirebaseAuth()
    const activeUser = auth.currentUser
    if (!activeUser) throw new Error('You must be signed in to change account type')
    const generation = ++authGeneration.current
    const { apiRequest } = await import('@/lib/api')
    const data = await apiRequest<{ role: 'buyer' | 'vendor' }>('/users/role', { method: 'POST', body: JSON.stringify({ role: next }) }, activeUser)
    if (generation === authGeneration.current) setRoleState(data.role)
  }

  const value = useMemo<AuthContextValue>(() => ({
    user,
    role,
    loading,
    roleLoadFailed,
    configured: isFirebaseConfigured,
    initializationFailed,
    retryRoleLoad,
    signInWithEmail: async (email, password) => {
      const { auth, sdk } = await loadFirebaseAuth()
      await sdk.signInWithEmailAndPassword(auth, email.trim(), password)
    },
    createAccount: async (name, email, password) => {
      const { auth, sdk } = await loadFirebaseAuth()
      const credential = await sdk.createUserWithEmailAndPassword(auth, email.trim(), password)
      await sdk.updateProfile(credential.user, { displayName: name.trim() })
    },
    signInWithGoogle: async () => {
      const { auth, sdk } = await loadFirebaseAuth()
      await sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider())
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
  }), [initializationFailed, loading, retryRoleLoad, role, roleLoadFailed, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within FirebaseAuthProvider')
  return context
}
