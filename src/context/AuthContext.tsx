import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { auth } from '../firebase/config'
import { createUserProfile, getUserProfile, touchLastLogin } from '../services/userService'
import { logAudit } from '../services/auditService'
import type { AppUser } from '../types'

interface AuthContextValue {
  firebaseUser: User | null
  profile: AppUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

// Auto-logout after this much idle time (ms). Church-office shared
// computers are the main reason this exists.
const IDLE_TIMEOUT_MS = 20 * 60 * 1000

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<AppUser | null>(null)
  const [loading, setLoading] = useState(true)
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user)
      if (user) {
        const p = await getUserProfile(user.uid)
        setProfile(p)
      } else {
        setProfile(null)
      }
      setLoading(false)
    })
    return unsub
  }, [])

  // Idle-timeout auto-logout
  useEffect(() => {
    if (!firebaseUser) return

    const resetTimer = () => {
      if (idleTimer.current) clearTimeout(idleTimer.current)
      idleTimer.current = setTimeout(() => {
        signOut(auth)
      }, IDLE_TIMEOUT_MS)
    }

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart']
    events.forEach((e) => window.addEventListener(e, resetTimer))
    resetTimer()

    return () => {
      events.forEach((e) => window.removeEventListener(e, resetTimer))
      if (idleTimer.current) clearTimeout(idleTimer.current)
    }
  }, [firebaseUser])

  const login = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password)
    const p = await getUserProfile(cred.user.uid)
    setProfile(p)
    await touchLastLogin(cred.user.uid)
    await logAudit({
      actorId: cred.user.uid,
      actorName: p?.name ?? email,
      action: 'login',
      targetType: 'user',
      targetId: cred.user.uid,
    })
  }

  const register = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    const p = await createUserProfile(cred.user.uid, name, email)
    setProfile(p as AppUser)
    await logAudit({
      actorId: cred.user.uid,
      actorName: name,
      action: 'register',
      targetType: 'user',
      targetId: cred.user.uid,
      details: p.status === 'active' ? 'first user — auto-activated as administrator' : 'pending approval',
    })
  }

  const logout = async () => {
    if (firebaseUser) {
      await logAudit({
        actorId: firebaseUser.uid,
        actorName: profile?.name ?? firebaseUser.email ?? 'unknown',
        action: 'logout',
        targetType: 'user',
        targetId: firebaseUser.uid,
      })
    }
    await signOut(auth)
  }

  return (
    <AuthContext.Provider value={{ firebaseUser, profile, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
