import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import { getRoleDestination, supabase, supabaseConfigured } from '../auth/supabaseClient.js'
import FeedbackNotice from '../components/FeedbackNotice.jsx'
import logClientError from '../utils/logClientError.js'
import './AuthPage.css'

function AcceptInvitePage() {
  const { session, profile, isLoading, profileError, refreshProfile } = useAuth()
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setIsSubmitting(true)
    setNotice(null)

    try {
      if (!supabase) throw new Error('Authentication is not configured.')
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      const { profile: userProfile, error: profileLoadError } = await refreshProfile()
      if (profileLoadError || !userProfile) throw new Error(profileLoadError || 'Your FitCo profile is unavailable.')
      window.location.replace(getRoleDestination(userProfile.role))
    } catch (error) {
      logClientError('Invitation acceptance failed', error)
      setNotice({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to accept this invitation.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return <main className="auth-page"><section className="auth-card"><h1>Loading invitation…</h1></section></main>
  }

  if (!session) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <a className="auth-brand" href="/">FitCo</a>
          <h1>Invitation link unavailable</h1>
          <FeedbackNotice
            type="error"
            className="auth-feedback"
            message={profileError || 'This link may have expired. Ask the inviter to send a new one.'}
          />
          <a className="auth-switch" href="/login">Go to sign in</a>
        </section>
      </main>
    )
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="invite-title">
        <a className="auth-brand" href="/">FitCo</a>
        <span className="auth-eyebrow">INVITATION</span>
        <h1 id="invite-title">Set your password</h1>
        <p className="auth-subtitle">Choose a password to finish setting up your FitCo account.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            <span>Password</span>
            <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={8} autoComplete="new-password" required />
          </label>
          {notice && <FeedbackNotice type={notice.type} className="auth-feedback" message={notice.message} />}
          <button type="submit" disabled={isSubmitting || !supabaseConfigured}>{isSubmitting ? 'Saving…' : 'Accept invitation'}</button>
        </form>
        {profile && <p className="auth-switch">Invited as {profile.role.replace('_', ' ')} for {profile.gym_name}.</p>}
      </section>
    </main>
  )
}

export default AcceptInvitePage
