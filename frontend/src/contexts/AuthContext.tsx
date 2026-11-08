
import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'

type AuthState = {
  session: Session | null
  role: string | null
  loading: boolean
}

const AuthContext = createContext<AuthState>({
  session: null,
  role: null,
  loading: true,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function loadRole(currentSession: Session | null) {
      if (!currentSession) {
        setRole(null)
        setLoading(false)
        return
      }

      setLoading(true)
      console.log("Logged-in user ID:", currentSession.user.id)

      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', currentSession.user.id)
        .maybeSingle()

      if (active) {
        console.log("Profile data:", data)
        console.log("Profile error:", error)
        console.log("Fetched role:", data?.role)

        setRole(error ? null : data?.role ?? null)
        setLoading(false)
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      void loadRole(data.session)
    })

    const { data } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!active) return

        setLoading(true)
        setSession(newSession)

        // Avoid querying Supabase inside the auth callback.
        setTimeout(() => {
          if (active) void loadRole(newSession)
        }, 0)
      },
    )

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  return (
    <AuthContext.Provider value={{ session, role, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
