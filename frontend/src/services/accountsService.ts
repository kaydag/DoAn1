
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

// Temporary mock database
let mockAccounts: Account[] = [
  {
    id: 'acc-001',
    displayName: 'Nguyen Minh Anh',
    email: 'minhanh@example.com',
    role: 'student',
    status: 'active',
    createdAt: '2026-10-12T08:30:00Z',
    totalPoints: 850,
  },
  {
    id: 'acc-002',
    displayName: 'Tran Hoang Nam',
    email: 'hoangnam@example.com',
    role: 'student',
    status: 'active',
    createdAt: '2026-10-15T10:15:00Z',
    totalPoints: 620,
  },
  {
    id: 'acc-003',
    displayName: 'Le Thu Ha',
    email: 'thuha@example.com',
    role: 'student',
    status: 'inactive',
    createdAt: '2026-09-20T04:20:00Z',
    totalPoints: 320,
  },
  {
    id: 'acc-004',
    displayName: 'Pham Gia Bao',
    email: 'giabao@example.com',
    role: 'student',
    status: 'active',
    createdAt: '2026-10-22T12:00:00Z',
    totalPoints: 1200,
  },
  {
    id: 'acc-005',
    displayName: 'Vo Khanh Linh',
    email: 'khanhlinh@example.com',
    role: 'student',
    status: 'suspended',
    createdAt: '2026-08-11T09:45:00Z',
    totalPoints: 150,
  },
  {
    id: 'acc-006',
    displayName: 'Administrator',
    email: 'admin@example.com',
    role: 'admin',
    status: 'active',
    createdAt: '2026-07-01T02:00:00Z',
    totalPoints: 0,
  },
  {
    id: 'acc-007',
    displayName: 'Do Minh Quan',
    email: 'minhquan@example.com',
    role: 'student',
    status: 'active',
    createdAt: '2026-11-02T07:30:00Z',
    totalPoints: 430,
  },
  {
    id: 'acc-008',
    displayName: 'Nguyen Bao Chau',
    email: 'baochau@example.com',
    role: 'student',
    status: 'inactive',
    createdAt: '2026-09-05T11:10:00Z',
    totalPoints: 90,
  },
  {
    id: 'acc-009',
    displayName: 'Bui Thanh Tung',
    email: 'thanhtung@example.com',
    role: 'student',
    status: 'active',
    createdAt: '2026-11-10T06:00:00Z',
    totalPoints: 760,
  },
  {
    id: 'acc-010',
    displayName: 'Hoang My Duyen',
    email: 'myduyen@example.com',
    role: 'student',
    status: 'suspended',
    createdAt: '2026-08-25T13:30:00Z',
    totalPoints: 210,
  },
  {
    id: 'acc-011',
    displayName: 'Dang Tuan Kiet',
    email: 'tuankiet@example.com',
    role: 'student',
    status: 'active',
    createdAt: '2026-11-15T03:45:00Z',
    totalPoints: 540,
  },
  {
    id: 'acc-012',
    displayName: 'Phan Ngoc Mai',
    email: 'ngocmai@example.com',
    role: 'student',
    status: 'active',
    createdAt: '2026-11-18T14:20:00Z',
    totalPoints: 980,
  },
]

// Simulate network latency
function simulateRequest(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 400)
  })
}

// Fetch account statistics
export async function getAccountStats(): Promise<AccountStats> {
  await simulateRequest()

  return {
    totalAccounts: mockAccounts.length,
    activeAccounts: mockAccounts.filter(
      (account) => account.status === 'active'
    ).length,
    suspendedAccounts: mockAccounts.filter(
      (account) => account.status === 'suspended'
    ).length,
    inactiveAccounts: mockAccounts.filter(
      (account) => account.status === 'inactive'
    ).length,
  }
}

// Fetch accounts with search, filters and pagination
export async function getAccounts(
  query: AccountQuery = {}
): Promise<AccountResponse> {
  await simulateRequest()

  const {
    search = '',
    role = 'all',
    status = 'all',
    page = 1,
    pageSize = 6,
  } = query

  const normalizedSearch = search.trim().toLowerCase()

  let filtered = [...mockAccounts]

  if (normalizedSearch) {
    filtered = filtered.filter(
      (account) =>
        account.displayName.toLowerCase().includes(normalizedSearch) ||
        account.email.toLowerCase().includes(normalizedSearch)
    )
  }

  if (role !== 'all') {
    filtered = filtered.filter((account) => account.role === role)
  }

  if (status !== 'all') {
    filtered = filtered.filter((account) => account.status === status)
  }

  // Newest registrations first
  filtered.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  )

  const total = filtered.length
  const totalPages = Math.ceil(total / pageSize)
  const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages))

  const startIndex = (safePage - 1) * pageSize

  return {
    data: filtered.slice(startIndex, startIndex + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  }
}

// Fetch one account
export async function getAccountById(
  id: string
): Promise<Account | null> {
  await simulateRequest()

  return mockAccounts.find((account) => account.id === id) ?? null
}

// Update account status
export async function updateAccountStatus(
  id: string,
  status: AccountStatus
): Promise<Account> {
  await simulateRequest()

  const index = mockAccounts.findIndex(
    (account) => account.id === id
  )

  if (index === -1) {
    throw new Error('Account not found')
  }

  mockAccounts[index] = {
    ...mockAccounts[index],
    status,
  }

  return { ...mockAccounts[index] }
}

// Update account role
export async function updateAccountRole(
  id: string,
  role: AccountRole
): Promise<Account> {
  await simulateRequest()

  const index = mockAccounts.findIndex(
    (account) => account.id === id
  )

  if (index === -1) {
    throw new Error('Account not found')
  }

  mockAccounts[index] = {
    ...mockAccounts[index],
    role,
  }

  return { ...mockAccounts[index] }
}
