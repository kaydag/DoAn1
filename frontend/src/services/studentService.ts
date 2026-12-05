
import { supabase } from '../lib/supabase'

export type StudentProfile = {
  display_name: string | null
  role: string | null
  total_points: number | null
}

export async function getStudentProfile(
  userId: string,
): Promise<StudentProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, role, total_points')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load student profile: ${error.message}`)
  }

  return data
}
