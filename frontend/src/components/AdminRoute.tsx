
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function AdminRoute() {
  const { session, role, loading } = useAuth()

  if (loading) {
    return <p className="p-6 text-center">Đang tải...</p>
  }

  if (!session) {
    return <Navigate to="/admin/login" replace />
  }

  if (role !== 'admin') {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
