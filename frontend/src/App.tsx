
import { BrowserRouter, Route, Routes } from 'react-router-dom'

import ProtectedRoute from './components/ProtectedRoute'
import StudentLayout from './components/student/StudentLayout'
import AdminRoute from './components/AdminRoute'
import AdminLayout from './components/admin/AdminLayout'

import { AuthProvider } from './contexts/AuthContext'

import Home from './pages/Home'
import Login from './pages/Login'
import HomePage from './pages/HomePage'
import Dashboard from './pages/Dashboard'
import Learn from './pages/Learn'
import GreenActions from './pages/GreenAction'
import GreenActionDetail from './pages/GreenActionDetail'

import AdminDashboard from './pages/AdminDashboard'
import Accounts from './pages/Accounts'
import EditLesson from './pages/EditLesson'
import LearningManagement from './pages/LearningManagement'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Login />} />
          <Route path="/" element={<HomePage />} />

          {/* Protected student routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<StudentLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/green-actions/:id" element={<GreenActionDetail />} />
              <Route path="/green-actions" element={<GreenActions />} />
              <Route path="/learn" element={<Learn />} />
              <Route path="/scanner" element={<Home />} />
            </Route>
          </Route>

          {/* Protected admin routes */}
          <Route element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/accounts" element={<Accounts />} />
              <Route
                path="/admin/learning/lessons/:lessonId/edit"
                element={<EditLesson />}
              />
              <Route path="/admin/learning" element={<LearningManagement />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
