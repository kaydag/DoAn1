import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { StudentProfile } from '../services/studentService'

type AuthState = {
  recoveryActive: boolean
  session: Session | null
  profile: StudentProfile | null
  role: string | null
  loading: boolean
  refreshProfile: () => Promise<StudentProfile | null>
}

export const AuthContext = createContext<AuthState>({
  recoveryActive: false,
  session: null,
  profile: null,
  role: null,
  loading: true,
  refreshProfile: async () => null,
})

export const useAuth = () => useContext(AuthContext)
