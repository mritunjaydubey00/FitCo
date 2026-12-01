import { useEffect } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import { getRoleDestination } from '../auth/supabaseClient.js'
import FeedbackNotice from '../components/FeedbackNotice.jsx'
import './AuthPage.css'

function AuthCallbackPage() {
  const { profile, isLoading, profileError } = useAuth()

  useEffect(() => {
    if (profile) window.location.replace(getRoleDestination(profile.role))
  }, [profile])

  return (
    <main className="auth-page">
      <section className="auth-card">
        <a className="auth-brand" href="/">FitCo</a>
        <h1>{isLoading ? 'Confirming your account…' : profileError ? 'Account confirmation needs attention' : 'Account confirmed'}</h1>
        {profileError ? (
          <FeedbackNotice type="error" className="auth-feedback" message={profileError} />
        ) : (
          <p className="auth-subtitle">You’ll be sent to your FitCo workspace shortly.</p>
        )}
        {!isLoading && !profile && <a className="auth-switch" href="/login">Continue to sign in</a>}
      </section>
    </main>
  )
}

export default AuthCallbackPage
