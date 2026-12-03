import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { firebaseAuth, isFirebaseConfigured } from '@/lib/firebase'

type AuthContextValue = {
  user: User | null
  loading: boolean
  configured: boolean
  signInWithEmail: (email: string, password: string) => Promise<void>
  createAccount: (name: string, email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  signOutUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function requireFirebaseAuth() {
  if (!firebaseAuth) throw new Error('Firebase Authentication is not configured.')
  return firebaseAuth
}

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!firebaseAuth) {
      setLoading(false)
      return
    }
    return onAuthStateChanged(firebaseAuth, (nextUser) => {
      setUser(nextUser)
      setLoading(false)
    })
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    configured: isFirebaseConfigured,
    signInWithEmail: async (email, password) => {
      await signInWithEmailAndPassword(requireFirebaseAuth(), email.trim(), password)
    },
    createAccount: async (name, email, password) => {
      const credential = await createUserWithEmailAndPassword(requireFirebaseAuth(), email.trim(), password)
      await updateProfile(credential.user, { displayName: name.trim() })
    },
    signInWithGoogle: async () => {
      await signInWithPopup(requireFirebaseAuth(), new GoogleAuthProvider())
    },
    resetPassword: async (email) => {
      await sendPasswordResetEmail(requireFirebaseAuth(), email.trim())
    },
    signOutUser: async () => {
      await signOut(requireFirebaseAuth())
    },
  }), [loading, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within FirebaseAuthProvider')
  return context
}
