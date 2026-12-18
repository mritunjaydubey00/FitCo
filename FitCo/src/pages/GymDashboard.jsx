import { useEffect, useState } from 'react'
import AddMemberForm from '../components/AddMemberForm.jsx'
import FeedbackNotice from '../components/FeedbackNotice.jsx'
import RecordFeeForm from '../components/RecordFeeForm.jsx'
import TeamInviteForm from '../components/TeamInviteForm.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import logClientError from '../utils/logClientError.js'
import './GymDashboard.css'

const statCards = [
  { label: 'Total members', note: 'Registered members', icon: 'members', tone: 'green', metric: 'totalMembers' },
  { label: 'Joined this month', note: 'New memberships', icon: 'new', tone: 'blue', metric: 'joinedThisMonth' },
  { label: 'Fees due in 2 days', note: 'Unpaid, due today through 2 days', icon: 'soon', tone: 'amber', metric: 'feesDueSoon' },
  { label: 'Overdue fees', note: 'Unpaid, past due date', icon: 'overdue', tone: 'red', metric: 'overdueFees' },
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
  const [isFeeFormOpen, setIsFeeFormOpen] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const [dashboardNotice, setDashboardNotice] = useState(null)
  const [dashboardResult, setDashboardResult] = useState(null)
  const [dashboardRefresh, setDashboardRefresh] = useState(0)
  const [payingFeeId, setPayingFeeId] = useState(null)

  useEffect(() => {
    if (!gymId || !session?.access_token) return undefined

    const controller = new AbortController()

    async function loadDashboard() {
      try {
        const response = await fetch('/api/dashboard', {
          headers: { Authorization: `Bearer ${session.access_token}` },
          signal: controller.signal,
        })
        const responseText = await response.text()
        let result = null

        if (responseText) {
          try {
            result = JSON.parse(responseText)
          } catch {
            result = null
          }
        }

        if (!response.ok) {
          throw new Error(result?.error || `The dashboard service returned an unexpected response (HTTP ${response.status}).`)
        }

        if (!Array.isArray(result?.monthlyJoins) || !Array.isArray(result?.outstandingFees)) {
          throw new Error('The dashboard service returned an invalid response. Please try again.')
        }

        setDashboardResult({
          gymId,
          refresh: dashboardRefresh,
          data: result,
          error: '',
        })
      } catch (error) {
        if (controller.signal.aborted) return
        logClientError('Gym dashboard data lookup failed', error)
        setDashboardResult({
          gymId,
          refresh: dashboardRefresh,
          data: null,
          error: error instanceof Error ? error.message : 'Unable to load your gym dashboard.',
        })
      }
    }

    loadDashboard()
    return () => controller.abort()
  }, [gymId, session?.access_token, dashboardRefresh])
  const hasDashboardAccess = Boolean(gymId && session?.access_token)
  const dashboardData = dashboardResult?.gymId === gymId ? dashboardResult.data : null
  const dashboardError =
    dashboardResult?.gymId === gymId && dashboardResult.refresh === dashboardRefresh
      ? dashboardResult.error
      : ''
  const isDashboardLoading =
    hasDashboardAccess &&
    (dashboardResult?.gymId !== gymId || dashboardResult.refresh !== dashboardRefresh)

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

  async function handleMarkFeePaid(fee) {
    const confirmed = window.confirm(
      `Record ${fee.memberName}’s fee as paid? This updates FitCo only and does not charge the member.`,
    )
    if (!confirmed) return

    setDashboardNotice(null)
    setPayingFeeId(fee.id)

    try {
      const response = await fetch(`/api/fees/${fee.id}/mark-paid`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session?.access_token || ''}` },
      })
      const responseText = await response.text()
      let result = null

      if (responseText) {
        try {
          result = JSON.parse(responseText)
        } catch {
          result = null
        }
      }

      if (!response.ok) {
        throw new Error(result?.error || `The fee service returned an unexpected response (HTTP ${response.status}).`)
      }

      setDashboardNotice({ type: 'success', message: `${fee.memberName}’s payment was recorded.` })
      setDashboardRefresh((current) => current + 1)
    } catch (error) {
      logClientError('Membership fee payment update failed', error)
      setDashboardNotice({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to update this fee.',
      })
    } finally {
      setPayingFeeId(null)
    }
  }

  function handleFeeSaved(message) {
    setDashboardNotice({ type: 'success', message })
    setIsFeeFormOpen(false)
    setDashboardRefresh((current) => current + 1)
  }

  const monthlyJoins = dashboardData?.monthlyJoins || []
  const maxMonthlyJoins = Math.max(1, ...monthlyJoins.map((month) => month.count))
  const formattedCount = (value) => (
    typeof value === 'number'
      ? value.toLocaleString()
      : isDashboardLoading
        ? '…'
        : '—'
  )
  const formattedDate = (date) => new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`))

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
        {dashboardError && <FeedbackNotice type="error" message={dashboardError} />}
        {dashboardNotice && <FeedbackNotice type={dashboardNotice.type} message={dashboardNotice.message} />}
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
          {statCards.map((stat) => (
            <article className="dashboard-stat-card" key={stat.label}>
              <div className="dashboard-stat-topline">
                <span className={`dashboard-stat-icon is-${stat.tone}`}><StatIcon name={stat.icon} /></span>
                <span className="dashboard-stat-menu" aria-hidden="true">•••</span>
              </div>
              <p className="dashboard-stat-label">{stat.label}</p>
              <div className="dashboard-stat-bottomline">
                <strong>{formattedCount(dashboardData?.[stat.metric])}</strong>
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
            <span className="dashboard-period"><span /> Last 12 months</span>
          </div>
          <div className="dashboard-overview-content">
            <div className="dashboard-overview-copy">
              <span className="dashboard-overview-number">{formattedCount(dashboardData?.totalMembers)}</span>
              <span className="dashboard-overview-caption">members in your community</span>
            </div>
            <div className="dashboard-bars" aria-label="New memberships by month, last 12 months">
              {monthlyJoins.map((month, index) => {
                const monthDate = new Date(`${month.month}T00:00:00.000Z`)
                const label = new Intl.DateTimeFormat(undefined, {
                  month: 'short',
                  timeZone: 'UTC',
                }).format(monthDate)
                const height = month.count === 0 ? 0 : Math.max(4, (month.count / maxMonthlyJoins) * 100)

                return (
                  <span
                    className={index === monthlyJoins.length - 1 ? 'is-current' : ''}
                    style={{ height: `${height}%` }}
                    title={`${label}: ${month.count} new ${month.count === 1 ? 'member' : 'members'}`}
                    key={month.month}
                  />
                )
              })}
            </div>
            <div className="dashboard-chart-labels">
              <span>{monthlyJoins[0]?.month ? formattedDate(monthlyJoins[0].month) : '—'}</span>
              <span>{monthlyJoins[monthlyJoins.length - 1]?.month ? formattedDate(monthlyJoins[monthlyJoins.length - 1].month) : '—'}</span>
            </div>
          </div>
        </section>

        <section className="dashboard-lower-panel" aria-label="Outstanding membership fees">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-eyebrow">PAYMENT TRACKING</span>
              <h2>Outstanding fees</h2>
            </div>
            <button className="dashboard-secondary-action" type="button" onClick={() => setIsFeeFormOpen(true)} disabled={!isGymContextReady}>
              Record a fee
            </button>
          </div>
          {dashboardData?.outstandingFees.length ? (
            <div className="dashboard-fee-table-wrap">
              <table className="dashboard-fee-table">
                <thead>
                  <tr>
                    <th scope="col">Member</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Due date</th>
                    <th scope="col"><span className="visually-hidden">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {dashboardData.outstandingFees.map((fee) => (
                    <tr key={fee.id}>
                      <td>{fee.memberName}</td>
                      <td>{Number(fee.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td>{formattedDate(fee.dueDate)}</td>
                      <td>
                        <button
                          className="dashboard-mark-paid"
                          type="button"
                          onClick={() => handleMarkFeePaid(fee)}
                          disabled={payingFeeId !== null}
                        >
                          {payingFeeId === fee.id ? 'Saving…' : 'Mark paid'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="dashboard-panel-note">Showing up to 20 unpaid fees. Payments are recorded manually; FitCo does not process them.</p>
            </div>
          ) : isDashboardLoading ? (
            <p className="dashboard-empty-state" role="status">Loading outstanding fees…</p>
          ) : dashboardError ? (
            <p className="dashboard-empty-state">Outstanding fees are unavailable until dashboard data loads.</p>
          ) : (
            <p className="dashboard-empty-state">No unpaid fees recorded. Use “Record a fee” to add one.</p>
          )}
        </section>

        {!gymId && (
          <p className="dashboard-demo-note">
            This account is not linked to a gym yet. Contact FitCo support to finish gym setup.
          </p>
        )}
      </main>
      {isMemberFormOpen && (
        <AddMemberForm
          gymId={gymId}
          isGymContextReady={isGymContextReady}
          isGymContextLoading={false}
          gymName={gymName}
          onClose={() => setIsMemberFormOpen(false)}
          onMemberAdded={() => setDashboardRefresh((current) => current + 1)}
        />
      )}
      {isFeeFormOpen && (
        <RecordFeeForm
          accessToken={session?.access_token}
          onClose={() => setIsFeeFormOpen(false)}
          onSaved={handleFeeSaved}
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
