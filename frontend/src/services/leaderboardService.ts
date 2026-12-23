
import { supabase } from '../lib/supabase'

export type LeaderboardPeriod = 'weekly' | 'all_time'

export type LeaderboardEntry = {
  user_id: string
  display_name: string
  points: number
  rank: number
  is_current_user: boolean
}

export async function getLeaderboard(
  period: LeaderboardPeriod,
): Promise<LeaderboardEntry[]> {
  const { data, error } = await supabase.rpc(
    'student_get_leaderboard',
    { p_period: period },
  )

  if (error) {
    console.error('Error fetching leaderboard:', error)
    throw error
  }

  return (data ?? []) as LeaderboardEntry[]
}
