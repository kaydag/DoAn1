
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
  refreshProfile: () => Promise<StudentProfile | null>
}

const AuthContext = createContext<AuthState>({
  updateDisplayName: () => {},
  recoveryActive: false,
  session: null,
  profile: null,
  role: null,
  loading: true,
  refreshProfile: async () => null,
})

const PROFILE_CHECK_INTERVAL = 15_000

export function AuthProvider({ children }: { children: ReactNode }) {
  const [recoveryUser, setRecoveryUser] = useState<string | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [loading, setLoading] = useState(true)

  async function refreshProfile(): Promise<StudentProfile | null> {
    if (!session) {
      setProfile(null)
      return null
    }

    const updatedProfile = await getStudentProfile(session.user.id)
    setProfile(updatedProfile)

    return updatedProfile
  }

  useEffect(() => {
    let active = true
    let requestId = 0
    let latestSession: Session | null = null
    let authTimeout: ReturnType<typeof setTimeout> | undefined

    async function loadProfile(
      currentSession: Session | null,
      showLoading = true,
    ) {
      const currentRequestId = ++requestId

      if (!currentSession) {
        if (active) {
          setProfile(null)
          setLoading(false)
        }
        return
      }

      if (active && showLoading) {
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
      } finally {
        if (active && currentRequestId === requestId) {
          setLoading(false)
        }
      }
    }

    function refreshCurrentProfile() {
      if (latestSession) {
        void loadProfile(latestSession, false)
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

      latestSession = data.session
      setSession(data.session)
      void loadProfile(data.session)
    }

    void initializeAuth()

    const { data } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        if (!active) return

        latestSession = newSession
        setSession(newSession)
        setLoading(true)

        authTimeout = setTimeout(() => {
          if (active) {
            void loadProfile(newSession)
          }
        }, 0)
      },
    )

    window.addEventListener('focus', refreshCurrentProfile)

    document.addEventListener(
      'visibilitychange',
      refreshCurrentProfile,
    )

    const intervalId = window.setInterval(
      refreshCurrentProfile,
      PROFILE_CHECK_INTERVAL,
    )

    return () => {
      active = false
      requestId++

      if (authTimeout) {
        clearTimeout(authTimeout)
      }

      window.clearInterval(intervalId)
      window.removeEventListener('focus', refreshCurrentProfile)
      document.removeEventListener(
        'visibilitychange',
        refreshCurrentProfile,
      )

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
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
