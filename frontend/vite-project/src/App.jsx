import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminDashboard from './components/AdminDashboard'
import Foods from './components/Foods'
import Header from './components/Header'
import Home from './components/Home'
import Login from './components/Login'
import Register from './components/Register'
import Track from './components/Track'

function isAdminAuthenticated() {
  const token = localStorage.getItem('nutrify_token')
  if (!token) return false

  const rawUser = localStorage.getItem('nutrify_user')
  if (rawUser) {
    try {
      const parsed = JSON.parse(rawUser)
      if (parsed && parsed.role === 'admin') return true
      if (parsed && parsed.role) return false
    } catch {
      // Fallback to JWT decode
    }
  }

  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(atob(base64))
    return decoded?.role === 'admin'
  } catch {
    return false
  }
}

function AdminRoute({ children }) {
  if (!isAdminAuthenticated()) {
    return <Navigate to="/" replace />
  }
  return children
}

function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/foods" element={<Foods />} />
        <Route path="/track" element={<Track />} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />
        <Route path="/create-food" element={<Navigate to="/admin" replace />} />
        <Route path="/addfood" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
