import { useEffect } from 'react'
import './App.css'
import { useAuth } from './auth/AuthContext.jsx'
import { AuthProvider } from './auth/AuthProvider.jsx'
import { getRoleDestination } from './auth/supabaseClient.js'
import FeedbackNotice from './components/FeedbackNotice.jsx'
import HomePage from './pages/HomePage.jsx'
import AuthPage from './pages/AuthPage.jsx'
import GymDashboard from './pages/GymDashboard.jsx'
import RoleLanding from './pages/RoleLanding.jsx'
import TermsComingSoon from './pages/TermsComingSoon.jsx'
import RegisterGym from './pages/registerGym.jsx'
import AcceptInvitePage from './pages/AcceptInvitePage.jsx'
import AuthCallbackPage from './pages/AuthCallbackPage.jsx'

const protectedRoutes = {
  '/dashboard': 'gym_owner',
  '/gym/dashboard': 'gym_owner',
  '/member': 'member',
  '/gym/manager': 'manager',
  '/gym/staff': 'staff',
}

function ProtectedRoute({ role, children }) {
  const { session, profile, isLoading, profileError } = useAuth()
  const expectedRoute = profile ? getRoleDestination(profile.role) : null
  const isEmailConfirmed = Boolean(session?.user?.email_confirmed_at || session?.user?.confirmed_at)

  useEffect(() => {
    if (!isLoading && !session) window.location.replace('/login')
    else if (!isLoading && session && !isEmailConfirmed) window.location.replace('/login')
    else if (!isLoading && profile && profile.role !== role) window.location.replace(expectedRoute)
  }, [isLoading, session, isEmailConfirmed, profile, profileError, role, expectedRoute])

  if (isLoading) return <p className="route-status">Loading your FitCo account…</p>
  if (!session) return <p className="route-status">Please <a href="/login">sign in</a> to continue.</p>
  if (!isEmailConfirmed) return <p className="route-status">Confirm your email address to continue.</p>
  if (profileError && !profile) {
    return <FeedbackNotice type="error" className="route-feedback" message={profileError} />
  }
  if (!profile || profile.role !== role) return <p className="route-status">Taking you to your workspace…</p>
  return children
}

function AppRoutes() {
  const path = window.location.pathname
  const role = protectedRoutes[path]

  if (path === '/terms') return <TermsComingSoon />
  if (path === '/login') return <AuthPage mode="login" />
  if (path === '/signup') return <AuthPage mode="signup" />
  if (path === '/auth/callback') return <AuthCallbackPage />
  if (path === '/accept-invite') return <AcceptInvitePage />
  if (path === '/') return <HomePage />
  if (path === '/register-gym') return <RegisterGym />

  if (role === 'gym_owner') {
    return <ProtectedRoute role={role}><GymDashboard /></ProtectedRoute>
  }
  if (role) {
    return <ProtectedRoute role={role}><RoleLanding role={role} /></ProtectedRoute>
  }

  return <HomePage />
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}

export default App
