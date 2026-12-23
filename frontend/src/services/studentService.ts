
import { supabase } from '../lib/supabase'

export type StudentProfile = {
  display_name: string | null
  role: string | null
  total_points: number | null
  status: 'active' | 'suspended' | 'inactive'
  created_at: string
}

export async function getStudentProfile(
  userId: string,
): Promise<StudentProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, role, total_points, status, created_at')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load student profile: ${error.message}`)
  }

  return data
}

export async function updateStudentDisplayName(
  displayName: string,
): Promise<string> {
  const { data, error } = await supabase.rpc(
    'student_update_display_name',
    {
      p_display_name: displayName,
    },
  )

  if (error) {
    throw new Error(error.message)
  }

  return data as string
}
