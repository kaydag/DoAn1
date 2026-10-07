import { BrowserRouter, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './contexts/AuthContext'
import Home from './pages/Home'
import Login from './pages/Login'
import HomePage from './pages/HomePage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/scanner" element={<Home />} />
          </Route>
          <Route path="/" element={<HomePage/>}/>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
