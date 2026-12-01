import { useState } from 'react'
import AddMemberForm from '../components/AddMemberForm.jsx'
import FeedbackNotice from '../components/FeedbackNotice.jsx'
import TeamInviteForm from '../components/TeamInviteForm.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import logClientError from '../utils/logClientError.js'
import './GymDashboard.css'

const stats = [
  {
    label: 'Total members',
    value: '248',
    note: 'Active gym members',
    icon: 'members',
    tone: 'green',
  },
  {
    label: 'Joined this month',
    value: '18',
    note: 'New memberships',
    icon: 'new',
    tone: 'blue',
  },
  {
    label: 'Fee due in 2 days',
    value: '7',
    note: 'Coming up soon',
    icon: 'soon',
    tone: 'amber',
  },
  {
    label: 'Overdue fees',
    value: '12',
    note: 'Need your attention',
    icon: 'overdue',
    tone: 'red',
  },
]

function StatIcon({ name }) {
  const paths = {
    members: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19v-1.5a5.5 5.5 0 0 1 11 0V19z" /><path d="M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 3.5 4.8V19" /></>,
    new: <><circle cx="10" cy="10" r="7" /><path d="M10 6.5v7M6.5 10h7" /><path d="M16 16l4 4" /></>,
    soon: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
    overdue: <><path d="M12 3 21 19H3z" /><path d="M12 9v4M12 16.5h.01" /></>,
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

function GymDashboard() {
  const { profile, session, signOut } = useAuth()
  const gymId = profile.gym_id
  const gymName = profile.gym_name || 'Gym'
  const isGymContextReady = Boolean(gymId && profile.gym_name)
  const [isMemberFormOpen, setIsMemberFormOpen] = useState(false)
  const [isTeamInviteOpen, setIsTeamInviteOpen] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  const [today] = useState(() => new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date()))
  const initials = profile.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  async function handleSignOut() {
    setSignOutError('')
    try {
      await signOut()
      window.location.replace('/login')
    } catch (error) {
      logClientError('Gym owner sign-out failed', error)
      setSignOutError(error instanceof Error ? error.message : 'Unable to sign out.')
    }
  }

  return (
    <div className="gym-dashboard">
      <header className="dashboard-header">
        <a
          className="dashboard-brand"
          href="/dashboard"
          aria-label="FitCo dashboard home"
        >
          <span className="dashboard-brand-mark" aria-hidden="true">F</span>
          <span className="dashboard-brand-copy">
            <strong>FitCo</strong>
            <span>GYM MANAGEMENT</span>
          </span>
        </a>

        <div className="dashboard-header-divider" />

        <div className="dashboard-gym-name">
          <span className="dashboard-eyebrow">YOUR GYM</span>
          <strong>{gymName}</strong>
        </div>

        <button className="dashboard-account" type="button" aria-label={`Sign out ${profile.name}`} onClick={handleSignOut}>
          <span className="dashboard-avatar">{initials}</span>
          <span className="dashboard-account-copy">
            <strong>{profile.name}</strong>
            <span>{profile.role.replace('_', ' ')}</span>
          </span>
          <span className="dashboard-signout-label">Sign out</span>
        </button>
      </header>

      <main className="dashboard-main">
        {signOutError && <FeedbackNotice type="error" message={signOutError} />}
        <div className="dashboard-welcome-row">
          <div>
            <p className="dashboard-date">{today}</p>
            <h1>Welcome, {profile.name}</h1>
            <p className="dashboard-welcome-subtitle">Here’s what’s happening at {gymName} today.</p>
          </div>
          <div className="dashboard-actions">
            <button className="dashboard-primary-action" type="button" onClick={() => setIsMemberFormOpen(true)} disabled={!isGymContextReady}>
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              Add a member
            </button>
            {profile.role === 'gym_owner' && (
              <button className="dashboard-secondary-action" type="button" onClick={() => setIsTeamInviteOpen(true)}>
                Invite team member
              </button>
            )}
          </div>
        </div>

        <section className="dashboard-stats" aria-label="Gym membership statistics">
          {stats.map((stat) => (
            <article className="dashboard-stat-card" key={stat.label}>
              <div className="dashboard-stat-topline">
                <span className={`dashboard-stat-icon is-${stat.tone}`}><StatIcon name={stat.icon} /></span>
                <span className="dashboard-stat-menu" aria-hidden="true">•••</span>
              </div>
              <p className="dashboard-stat-label">{stat.label}</p>
              <div className="dashboard-stat-bottomline">
                <strong>{stat.value}</strong>
                <span>{stat.note}</span>
              </div>
            </article>
          ))}
        </section>

        <section className="dashboard-lower-panel" aria-label="Membership overview">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-eyebrow">MEMBERSHIP OVERVIEW</span>
              <h2>Your gym at a glance</h2>
            </div>
            <span className="dashboard-period"><span /> This month</span>
          </div>
          <div className="dashboard-overview-content">
            <div className="dashboard-overview-copy">
              <span className="dashboard-overview-number">248</span>
              <span className="dashboard-overview-caption">members in your community</span>
            </div>
            <div className="dashboard-bars" aria-label="Illustrative monthly membership activity">
              {[34, 49, 42, 63, 52, 76, 61, 86, 69, 94, 75, 100].map((height, index) => (
                <span className={index === 11 ? 'is-current' : ''} style={{ height: `${height}%` }} key={index} />
              ))}
            </div>
            <div className="dashboard-chart-labels"><span>Earlier</span><span>Today</span></div>
          </div>
        </section>
        {!gymId ? (
          <p className="dashboard-demo-note">
            This account is not linked to a gym yet. Contact FitCo support to finish gym setup.
          </p>
        ) : (
          <p className="dashboard-demo-note">Sample dashboard statistics — member totals are not connected yet.</p>
        )}
      </main>
      {isMemberFormOpen && (
        <AddMemberForm
          gymId={gymId}
          isGymContextReady={isGymContextReady}
          isGymContextLoading={false}
          gymName={gymName}
          onClose={() => setIsMemberFormOpen(false)}
        />
      )}
      {isTeamInviteOpen && (
        <TeamInviteForm
          accessToken={session.access_token}
          gymName={gymName}
          onClose={() => setIsTeamInviteOpen(false)}
        />
      )}
    </div>
  )
}

export default GymDashboard
