import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function ProtectedRoute() {
  const { session, loading } = useAuth()
  if (loading) return <p className="p-6 text-center text-gray-500">Đang tải...</p>
  return session ? <Outlet /> : <Navigate to="/login" replace />
}
