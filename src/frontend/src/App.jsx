import { useEffect, useRef, useState } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import Spinner from 'react-bootstrap/Spinner'
import Home from './pages/Home'
import Game from './pages/Game'
import Login from './pages/Login'
import Register from './pages/Register'
import PrivacyPolicy from './pages/PrivacyPolicy'
import TermsOfService from './pages/TermsOfService'
import NotFound from './pages/NotFound'
import { getCsrfToken } from './csrf'
import { apiFetch, setOnAuthExpired } from './api'

const SESSION_ENDED_NOTICE = 'Your session has ended. Please sign in again.'

export function App() {
  const routerNavigate = useNavigate()

  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [notice, setNotice] = useState(null)
  const userRef = useRef(null)

  useEffect(() => {
    userRef.current = user
  }, [user])

  useEffect(() => {
    setOnAuthExpired(() => {
      if (!userRef.current) {
        return
      }
      setNotice(SESSION_ENDED_NOTICE)
      setUser(null)
      routerNavigate('/')
    })
  }, [routerNavigate])

  useEffect(() => {
    async function checkSession() {
      if (!getCsrfToken()) {
        setCheckingSession(false)
        return
      }

      const response = await apiFetch('/api/users/me/')
      if (response.ok) {
        const data = await response.json()
        setUser(data)
      } else {
        setNotice(SESSION_ENDED_NOTICE)
      }
      setCheckingSession(false)
    }
    checkSession()
  }, [])

  async function handleLogout() {
    await apiFetch('/api/auth/logout/', {
      method: 'POST',
      headers: { 'X-CSRFToken': getCsrfToken() },
    })
    setNotice('You have been logged out.')
    setUser(null)
    routerNavigate('/')
  }

  function navigate(view) {
    setNotice(null)
    if (view === 'home') {
      routerNavigate('/')
    } else {
      routerNavigate('/' + view)
    }
  }

  function goHome(nextUser) {
    setNotice(null)
    if (nextUser) {
      setUser(nextUser)
    }
    routerNavigate('/', { replace: true })
  }

  if (checkingSession) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '100vh' }}>
        <Spinner animation="border" className="accent-neon mb-3" />
        <span className="text-body-secondary">Loading…</span>
      </div>
    )
  }

  return (
    <Routes>
      <Route
        path="/"
        element={<Home onNavigate={navigate} user={user} onLogout={handleLogout} onUserUpdated={setUser}
                notice={notice} onCloseNotice={() => setNotice(null)} />}
      />
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login onNavigate={navigate} onAuthed={goHome} />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/" replace /> : <Register onNavigate={navigate} onAuthed={goHome} />}
      />
      <Route
        path="/game"
        element={
          user ? (
            <Game onNavigate={navigate} user={user} onLogout={handleLogout} onUserUpdated={setUser} />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />
      <Route
        path="/privacy"
        element={<PrivacyPolicy onNavigate={navigate} user={user} />}
      />
      <Route
        path="/terms"
        element={<TermsOfService onNavigate={navigate} user={user} />}
      />
      <Route path="*" element={<NotFound onNavigate={navigate} user={user} />} />
    </Routes>
  )
}
