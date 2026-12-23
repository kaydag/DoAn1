
import { supabase } from '../lib/supabase'

export type AccountRole = 'student' | 'admin'

export type AccountStatus = 'active' | 'suspended' | 'inactive'

export type Account = {
  id: string
  displayName: string
  email: string
  role: AccountRole
  status: AccountStatus
  createdAt: string
  totalPoints: number
}

export type AccountStats = {
  totalAccounts: number
  activeAccounts: number
  suspendedAccounts: number
  inactiveAccounts: number
}

export type AccountQuery = {
  search?: string
  role?: AccountRole | 'all'
  status?: AccountStatus | 'all'
  page?: number
  pageSize?: number
}

export type AccountResponse = {
  data: Account[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

// Fetch account statistics
export async function getAccountStats(): Promise<AccountStats> {
  const { data, error } = await supabase.rpc(
    'admin_get_account_stats'
  )

  if (error) {
    throw new Error(`Failed to load account statistics: ${error.message}`)
  }

  return data as AccountStats
}

// Fetch accounts with search, filters and pagination
export async function getAccounts(
  query: AccountQuery = {}
): Promise<AccountResponse> {
  const {
    search = '',
    role = 'all',
    status = 'all',
    page = 1,
    pageSize = 6,
  } = query

  const { data, error } = await supabase.rpc(
    'admin_get_accounts',
    {
      p_search: search,
      p_role: role,
      p_status: status,
      p_page: page,
      p_page_size: pageSize,
    }
  )

  if (error) {
    throw new Error(`Failed to load accounts: ${error.message}`)
  }

  return data as AccountResponse
}

// Update account status
export async function updateAccountStatus(
  id: string,
  status: AccountStatus
): Promise<void> {
  const { error } = await supabase.rpc(
    'admin_update_account_status',
    {
      p_user_id: id,
      p_status: status,
    }
  )

  if (error) {
    throw new Error(`Failed to update account status: ${error.message}`)
  }
}

// Update account role
export async function updateAccountRole(
  id: string,
  role: AccountRole
): Promise<void> {
  const { error } = await supabase.rpc(
    'admin_update_account_role',
    {
      p_user_id: id,
      p_role: role,
    }
  )

  if (error) {
    throw new Error(`Failed to update account role: ${error.message}`)
  }
}
