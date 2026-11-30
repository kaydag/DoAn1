
import { useCallback, useEffect, useState } from 'react'
import {
  getAccountStats,
  getAccounts,
  updateAccountStatus,
} from '../services/accountsService'

import type {
  Account,
  AccountRole,
  AccountStatus,
  AccountStats,
  AccountQuery,
} from '../services/accountsService'

import '../styles/Accounts.css'

const PAGE_SIZE = 6

export default function Accounts() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [stats, setStats] = useState<AccountStats | null>(null)

  const [search, setSearch] = useState('')
  const [role, setRole] = useState<AccountRole | 'all'>('all')
  const [status, setStatus] = useState<AccountStatus | 'all'>('all')

  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const loadAccounts = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const query: AccountQuery = {
        search,
        role,
        status,
        page,
        pageSize: PAGE_SIZE,
      }

      const [accountResult, statsResult] = await Promise.all([
        getAccounts(query),
        getAccountStats(),
      ])

      setAccounts(accountResult.data)
      setTotal(accountResult.total)
      setPage(accountResult.page)
      setTotalPages(accountResult.totalPages)
      setStats(statsResult)
    } catch (err) {
      console.error('Failed to load accounts:', err)
      setError('Unable to load accounts. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [search, role, status, page])

  useEffect(() => {
    loadAccounts()
  }, [loadAccounts])

  function handleSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handleRoleFilter(value: string) {
    setRole(value as AccountRole | 'all')
    setPage(1)
  }

  function handleStatusFilter(value: string) {
    setStatus(value as AccountStatus | 'all')
    setPage(1)
  }

  async function handleStatusChange(
    account: Account,
    newStatus: AccountStatus
  ) {
    if (account.status === newStatus) return

    setUpdatingId(account.id)

    try {
      await updateAccountStatus(account.id, newStatus)
      await loadAccounts()
    } catch (err) {
      console.error('Failed to update account:', err)
      setError('Unable to update account status.')
    } finally {
      setUpdatingId(null)
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  function getInitials(name: string) {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(-2)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
  }

  function getStatusLabel(value: AccountStatus) {
    return value.charAt(0).toUpperCase() + value.slice(1)
  }

  return (
    <div className="accounts-page">

      {/* Page heading */}
      <section className="accounts-heading">
        <div>
          <h1>Accounts</h1>
          <p>View and manage registered Green Habit users.</p>
        </div>

        <div className="accounts-heading-count">
          <span>👥</span>
          <span>{stats?.totalAccounts ?? '...' } accounts</span>
        </div>
      </section>

      {/* Statistics */}
      <section className="accounts-stats">
        <div className="accounts-stat-card">
          <div className="accounts-stat-top">
            <span>Total Accounts</span>
            <span className="accounts-stat-icon">👥</span>
          </div>
          <h2>{stats?.totalAccounts.toLocaleString() ?? '...'}</h2>
          <p>Registered users</p>
        </div>

        <div className="accounts-stat-card">
          <div className="accounts-stat-top">
            <span>Active</span>
            <span className="accounts-stat-icon">✓</span>
          </div>
          <h2>{stats?.activeAccounts.toLocaleString() ?? '...'}</h2>
          <p>Currently active</p>
        </div>

        <div className="accounts-stat-card">
          <div className="accounts-stat-top">
            <span>Suspended</span>
            <span className="accounts-stat-icon">⊘</span>
          </div>
          <h2>{stats?.suspendedAccounts.toLocaleString() ?? '...'}</h2>
          <p>Restricted accounts</p>
        </div>

        <div className="accounts-stat-card">
          <div className="accounts-stat-top">
            <span>Inactive</span>
            <span className="accounts-stat-icon">○</span>
          </div>
          <h2>{stats?.inactiveAccounts.toLocaleString() ?? '...'}</h2>
          <p>Inactive accounts</p>
        </div>
      </section>

      {/* Account directory */}
      <section className="accounts-directory">

        <div className="accounts-directory-header">
          <div>
            <h2>Account Directory</h2>
            <p>Search, filter and manage user accounts.</p>
          </div>

          <span className="accounts-result-count">
            {total} results
          </span>
        </div>

        {/* Search and filters */}
        <div className="accounts-toolbar">
          <div className="accounts-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>

          <select
            value={role}
            onChange={(e) => handleRoleFilter(e.target.value)}
            aria-label="Filter by role"
          >
            <option value="all">All roles</option>
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </select>

          <select
            value={status}
            onChange={(e) => handleStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {/* Table */}
        <div className="accounts-table-wrapper">
          <table className="accounts-table">
            <thead>
              <tr>
                <th>Account</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Points</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="accounts-message">
                    Loading accounts...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="accounts-message accounts-error">
                    {error}
                    <button type="button" onClick={loadAccounts}>
                      Retry
                    </button>
                  </td>
                </tr>
              ) : accounts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="accounts-message">
                    No accounts found. Try changing your search or filters.
                  </td>
                </tr>
              ) : (
                accounts.map((account) => (
                  <tr key={account.id}>
                    <td>
                      <div className="accounts-user">
                        <div className="accounts-avatar">
                          {getInitials(account.displayName)}
                        </div>

                        <div>
                          <strong>{account.displayName}</strong>
                          <span>{account.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className={`accounts-role role-${account.role}`}>
                        {account.role}
                      </span>
                    </td>

                    <td>
                      <span className={`accounts-status status-${account.status}`}>
                        <span />
                        {getStatusLabel(account.status)}
                      </span>
                    </td>

                    <td>{formatDate(account.createdAt)}</td>

                    <td>
                      <strong className="accounts-points">
                        {account.totalPoints.toLocaleString()}
                      </strong>
                    </td>

                    <td>
                      <select
                        className="accounts-action-select"
                        value={account.status}
                        disabled={updatingId === account.id}
                        onChange={(e) =>
                          handleStatusChange(
                            account,
                            e.target.value as AccountStatus
                          )
                        }
                        aria-label={`Change status for ${account.displayName}`}
                      >
                        <option value="active">Set active</option>
                        <option value="suspended">Suspend</option>
                        <option value="inactive">Set inactive</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && !error && (
          <div className="accounts-pagination">
            <span>
              Showing {total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}
              {'–'}
              {Math.min(page * PAGE_SIZE, total)} of {total} accounts
            </span>

            <div>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                ← Previous
              </button>

              <span className="accounts-page-number">
                {page} / {Math.max(totalPages, 1)}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || totalPages === 0}
                onClick={() => setPage((current) => current + 1)}
              >
                Next →
              </button>
            </div>
          </div>
        )}

      </section>
    </div>
  )
}
