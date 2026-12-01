import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import FeedbackNotice from '../components/FeedbackNotice.jsx'
import logClientError from '../utils/logClientError.js'
import './RoleLanding.css'

const roleTitles = {
  member: 'Your FitCo profile',
  manager: 'Gym manager workspace',
  staff: 'Gym staff workspace',
}

function RoleLanding({ role }) {
  const { profile, signOut } = useAuth()
  const [signOutError, setSignOutError] = useState('')

  async function handleSignOut() {
    setSignOutError('')
    try {
      await signOut()
      window.location.replace('/login')
    } catch (error) {
      logClientError('User sign-out failed', error)
      setSignOutError(error instanceof Error ? error.message : 'Unable to sign out.')
    }
  }

  return (
    <main className="role-landing">
      <header className="role-landing-header">
        <a href="/" className="role-landing-brand">FitCo</a>
        <button type="button" onClick={handleSignOut}>Sign out</button>
      </header>
      <section className="role-landing-card">
        {signOutError && <FeedbackNotice type="error" message={signOutError} />}
        <span className="role-landing-eyebrow">{role.replace('_', ' ')}</span>
        <h1>{roleTitles[role]}</h1>
        <p>Welcome, {profile.name}.</p>
        {role === 'member' ? (
          profile.gym_id ? (
            <p>Your current gym is <strong>{profile.gym_name}</strong>.</p>
          ) : profile.preferred_gym_id ? (
            <p>Your preferred gym is awaiting assignment. Your FitCo profile is ready.</p>
          ) : (
            <p>Your account is ready. You can be matched with a partner gym later.</p>
          )
        ) : (
          <p>You’re connected to <strong>{profile.gym_name}</strong>. Workspace tools will appear here as they’re enabled for your role.</p>
        )}
      </section>
    </main>
  )
}

export default RoleLanding
