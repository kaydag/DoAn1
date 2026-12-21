
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  getAdminGreenActions,
  setAdminGreenActionStatus,
} from '../../services/adminGreenActionService'

import type {
  AdminGreenAction,
} from '../../services/adminGreenActionService'

import '../../styles/admin/GreenActionManagement.css'

type StatusFilter = 'all' | 'active' | 'inactive'

export default function GreenActionManagement() {
  const navigate = useNavigate()

  const [actions, setActions] = useState<AdminGreenAction[]>([])
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  const loadActions = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getAdminGreenActions()
      setActions(data)
    } catch (err) {
      console.error('Failed to load green actions:', err)
      setError('Could not load green actions. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadActions()
  }, [loadActions])

  const categories = useMemo(() => {
    const map = new Map<number, string>()

    actions.forEach((action) => {
      if (action.category) {
        map.set(action.category.id, action.category.name)
      }
    })

    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [actions])

  const filteredActions = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return actions.filter((action) => {
      const matchesSearch =
        !keyword ||
        action.title.toLowerCase().includes(keyword) ||
        (action.description ?? '').toLowerCase().includes(keyword)

      const matchesCategory =
        categoryFilter === 'all' ||
        String(action.category_id) === categoryFilter

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && action.is_active) ||
        (statusFilter === 'inactive' && !action.is_active)

      return matchesSearch && matchesCategory && matchesStatus
    })
  }, [actions, search, categoryFilter, statusFilter])

  const activeCount = actions.filter((action) => action.is_active).length
  const inactiveCount = actions.length - activeCount

  async function handleToggleStatus(action: AdminGreenAction) {
    const nextStatus = !action.is_active

    try {
      setUpdatingId(action.id)
      setError('')

      await setAdminGreenActionStatus(action.id, nextStatus)

      setActions((current) =>
        current.map((item) =>
          item.id === action.id
            ? { ...item, is_active: nextStatus }
            : item,
        ),
      )
    } catch (err) {
      console.error('Failed to update green action:', err)
      setError('Could not update this action. Please try again.')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="admin-green-actions">
      <div className="admin-green-actions__header">
        <div>
          <span className="admin-green-actions__eyebrow">
            CONTENT MANAGEMENT
          </span>
          <h1>Green Actions</h1>
          <p>Manage student activities and their point rewards.</p>
        </div>

        <button
          className="admin-green-actions__create"
          onClick={() => navigate('/admin/green-actions/new')}
        >
          <span>+</span> Create Green Action
        </button>
      </div>

      <div className="admin-green-actions__stats">
        <div className="admin-green-actions__stat">
          <span>Total actions</span>
          <strong>{actions.length}</strong>
        </div>
        <div className="admin-green-actions__stat">
          <span>Active</span>
          <strong>{activeCount}</strong>
        </div>
        <div className="admin-green-actions__stat">
          <span>Inactive</span>
          <strong>{inactiveCount}</strong>
        </div>
      </div>

      <section className="admin-green-actions__panel">
        <div className="admin-green-actions__panel-header">
          <div>
            <h2>All activities</h2>
            <p>Manage the activities available to students.</p>
          </div>

          <button
            className="admin-green-actions__refresh"
            onClick={() => void loadActions()}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        <div className="admin-green-actions__filters">
          <input
            type="search"
            placeholder="Search activities..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as StatusFilter)
            }
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {error && (
          <div className="admin-green-actions__error">
            {error}
            <button onClick={() => void loadActions()}>Retry</button>
          </div>
        )}

        {loading ? (
          <div className="admin-green-actions__empty">
            Loading green actions...
          </div>
        ) : filteredActions.length === 0 ? (
          <div className="admin-green-actions__empty">
            <strong>
              {actions.length === 0
                ? 'No green actions yet'
                : 'No matching activities'}
            </strong>
            <p>
              {actions.length === 0
                ? 'Create your first green action to make it available to students.'
                : 'Try changing your search or filters.'}
            </p>
          </div>
        ) : (
          <div className="admin-green-actions__table-wrap">
            <table className="admin-green-actions__table">
              <thead>
                <tr>
                  <th>Activity</th>
                  <th>Category</th>
                  <th>Points</th>
                  <th>Repeatable</th>
                  <th>Details</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredActions.map((action) => (
                  <tr key={action.id}>
                    <td>
                      <div className="admin-green-actions__title-cell">
                        <strong>{action.title}</strong>
                        <span>
                          {action.description || 'No description'}
                        </span>
                      </div>
                    </td>

                    <td>
                      {action.category?.name ?? 'Uncategorized'}
                    </td>

                    <td>
                      <strong>{action.points} pts</strong>
                    </td>

                    <td>
                      {action.is_repeatable ? 'Daily' : 'One-time'}
                    </td>

                    <td>
                      <span
                        className={
                          action.has_details
                            ? 'admin-green-actions__detail complete'
                            : 'admin-green-actions__detail missing'
                        }
                      >
                        {action.has_details ? 'Complete' : 'Missing'}
                      </span>
                    </td>

                    <td>
                      <span
                        className={
                          action.is_active
                            ? 'admin-green-actions__status active'
                            : 'admin-green-actions__status inactive'
                        }
                      >
                        {action.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td>
                      <div className="admin-green-actions__row-actions">
                        <button
                          onClick={() =>
                            navigate(`/admin/green-actions/${action.id}/edit`)
                          }
                        >
                          Edit
                        </button>

                        <button
                          className={
                            action.is_active ? 'deactivate' : 'activate'
                          }
                          disabled={updatingId === action.id}
                          onClick={() => void handleToggleStatus(action)}
                        >
                          {updatingId === action.id
                            ? 'Saving...'
                            : action.is_active
                              ? 'Deactivate'
                              : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredActions.length > 0 && (
          <div className="admin-green-actions__footer">
            Showing {filteredActions.length} of {actions.length} activities
          </div>
        )}
      </section>
    </div>
  )
}
