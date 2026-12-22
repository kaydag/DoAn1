
import type { Session } from '@supabase/supabase-js'
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '../lib/supabase'
import {
  getStudentProfile,
  type StudentProfile,
} from '../services/studentService'

type AuthState = {
  updateDisplayName: (name: string) => void
  recoveryActive: boolean
  session: Session | null
  profile: StudentProfile | null
  role: string | null
  loading: boolean
}

const AuthContext = createContext<AuthState>({
  updateDisplayName: () => {},
  recoveryActive: false,
  session: null,
  profile: null,
  role: null,
  loading: true,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [recoveryUser, setRecoveryUser] = useState<string | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    let requestId = 0

    async function loadProfile(currentSession: Session | null) {
      const currentRequestId = ++requestId

      if (!currentSession) {
        if (active) {
          setProfile(null)
          setLoading(false)
        }
        return
      }

      if (active) {
        setLoading(true)
      }

      try {
        const studentProfile = await getStudentProfile(
          currentSession.user.id,
        )

        if (!active || currentRequestId !== requestId) return

        setProfile(studentProfile)
      } catch (error) {
        if (!active || currentRequestId !== requestId) return

        console.error('Failed to load student profile:', error)
        setProfile(null)
      }

      if (active && currentRequestId === requestId) {
        setLoading(false)
      }
    }

    async function initializeAuth() {
      const { data, error } = await supabase.auth.getSession()

      if (!active) return

      if (error) {
        console.error('Failed to load session:', error)
        setSession(null)
        setProfile(null)
        setLoading(false)
        return
      }

      setSession(data.session)
      void loadProfile(data.session)
    }

    void initializeAuth()

    const { data } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        if (!active) return

        if (event === 'PASSWORD_RECOVERY') setRecoveryUser(newSession?.user.id ?? null)
        else if (event === 'SIGNED_OUT' || event === 'SIGNED_IN' || event === 'USER_UPDATED') setRecoveryUser(null)
        setSession(newSession)
        setLoading(true)

        // Avoid querying Supabase directly inside the auth callback.
        setTimeout(() => {
          if (active) {
            void loadProfile(newSession)
          }
        }, 0)
      },
    )

    return () => {
      active = false
      requestId++
      data.subscription.unsubscribe()
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        updateDisplayName: name => setProfile(current => current ? { ...current, display_name: name } : null),
        recoveryActive: !!session && session.user.id === recoveryUser,
        session,
        profile,
        role: profile?.role ?? null,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
