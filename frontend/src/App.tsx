
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import ProtectedRoute from './components/ProtectedRoute'
import StudentLayout from './components/student/StudentLayout'
import AdminRoute from './components/AdminRoute'
import AdminLayout from './components/admin/AdminLayout'

import { AuthProvider } from './contexts/AuthContext'

import ScanPage from './pages/ScanPage'
import ScanResultPage from './pages/ScanResultPage'
import Login from './pages/Login'
import Profile from './pages/Profile'
import HomePage from './pages/HomePage'
import Dashboard from './pages/Dashboard'
import Learn from './pages/Learn'
import GreenActions from './pages/GreenAction'
import GreenActionDetail from './pages/GreenActionDetail'
import Resources from './pages/Resources'
import QuizLibrary from './pages/QuizLibrary'
import QuizAttempt from './pages/QuizAttempt'
import QuizResult from './pages/QuizResult'
import QuizHistory from './pages/QuizHistory'
import MyQuizzes from './pages/MyQuizzes'
import StudentQuizEditor from './pages/StudentQuizEditor'
import ResourceDetail from './pages/ResourceDetail'
import StudentLearningMap from './pages/StudentLearningMap'
import StudentLessonPage from './pages/student/StudentLessonPage'

import AdminDashboard from './pages/AdminDashboard'
import Accounts from './pages/Accounts'
import EditLesson from './pages/EditLesson'
import LearningManagement from './pages/LearningManagement'
import QuizManagement from './pages/QuizManagement'
import AdminQuizEditor from './pages/AdminQuizEditor'
import ResourceManagement from './pages/admin/ResourceManagement'
import ResourceEditor from './pages/admin/ResourceEditor'
import ResourceContentEditor from './pages/admin/ResourceContentEditor'
import TopicManagement from './pages/admin/TopicManagement'
import LearningTreeEditor from './pages/admin/LearningTreeEditor'
import GreenActionManagement from './pages/admin/GreenActionManagement'
import GreenActionEditor from './pages/admin/GreenActionEditor'

// Temporary page until the real page is implemented.
function StudentPlaceholder({ title }: { title: string }) {
  return (
    <div style={{ padding: '40px', maxWidth: '900px', margin: '0 auto' }}>
      <h1 style={{ color: '#263E30', marginBottom: '12px' }}>{title}</h1>
      <p style={{ color: '#788579', lineHeight: 1.6 }}>
        This section is being prepared. Come back soon!
      </p>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/reset-password" element={<Login key="reset" recovery="reset" />} />
          <Route path="/register" element={<Login />} />
          <Route path="/" element={<HomePage />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/scan/products/:id" element={<ScanResultPage />} />
          <Route path="/scanner" element={<Navigate to="/scan" replace />} />

          {/* Protected student routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<StudentLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />

              {/* Learning */}
              <Route path="/learn" element={<Learn />} />
              <Route
                path="/learn/:topicId"
                element={<StudentLearningMap />}
              />
              <Route
                path="/learn/:topicId/lesson/:lessonId"
                element={<StudentLessonPage />}
              />

              {/* Green actions */}
              <Route path="/green-actions/:id" element={<GreenActionDetail />} />
              <Route path="/green-actions" element={<GreenActions />} />

              {/* Resources */}
              <Route path="/resources-news" element={<Resources />} />
              <Route
                path="/resources-news/:resourceId"
                element={<ResourceDetail />}
              />

              {/* Quizzes */}
              <Route path="/quizzes" element={<QuizLibrary />} />
              <Route path="/quizzes/:quizId" element={<QuizAttempt />} />
              <Route
                path="/quizzes/:quizId/attempt/:attemptId"
                element={<QuizAttempt />}
              />
              <Route
                path="/quizzes/:quizId/result/:attemptId"
                element={<QuizResult />}
              />
              <Route
                path="/quizzes/:quizId/history"
                element={<QuizHistory />}
              />

              {/* Student quiz authoring */}
              <Route path="/my-quizzes" element={<MyQuizzes />} />
              <Route path="/my-quizzes/new" element={<StudentQuizEditor />} />
              <Route path="/my-quizzes/:id/edit" element={<StudentQuizEditor />} />

              {/* Other student sections */}
              <Route
                path="/leaderboard"
                element={<StudentPlaceholder title="Leaderboard" />}
              />
              <Route
                path="/suggestions"
                element={<StudentPlaceholder title="Suggestions" />}
              />

              {/* Student account */}
              <Route
                path="/profile"
                element={<Profile />}
              />
              <Route
                path="/settings"
                element={<StudentPlaceholder title="Settings" />}
              />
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
              <Route path="/admin/quizzes" element={<QuizManagement />} />
              <Route path="/admin/quizzes/new" element={<AdminQuizEditor />} />
              <Route path="/admin/quizzes/:id/edit" element={<AdminQuizEditor />} />
              <Route
                path="/admin/resources"
                element={<ResourceManagement />}
              />
              <Route
                path="/admin/resources/new"
                element={<ResourceEditor />}
              />
              <Route
                path="/admin/resources/:id/content"
                element={<ResourceContentEditor />}
              />

              <Route
                path="/admin/resources/:id/edit"
                element={<ResourceEditor />}
              />
              <Route
                path="/admin/learning/topics"
                element={<TopicManagement />}
              />
              <Route
                path="/admin/learning/topics/:topicId/tree"
                element={<LearningTreeEditor />}
              />
              <Route
                path="/admin/green-actions"
                element={<GreenActionManagement />}
              />
              <Route
                path="/admin/green-actions/new"
                element={<GreenActionEditor />}
              />
              <Route
                path="/admin/green-actions/:id/edit"
                element={<GreenActionEditor />}
              />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
