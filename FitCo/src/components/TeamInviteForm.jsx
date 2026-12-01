import { useState } from 'react'
import './AddMemberForm.css'
import './TeamInviteForm.css'
import FeedbackNotice from './FeedbackNotice.jsx'
import logClientError from '../utils/logClientError.js'

function TeamInviteForm({ accessToken, gymName, onClose }) {
  const [notice, setNotice] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setNotice(null)
    setIsSubmitting(true)

    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())

    try {
      const response = await fetch('/api/team-invitations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(values),
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result?.error || `The invitation service returned HTTP ${response.status}.`)
      }

      setNotice({ type: 'success', message: result.message })
      form.reset()
    } catch (error) {
      logClientError('Team invitation failed', error)
      setNotice({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to send this invitation.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="member-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="member-modal team-invite-modal" role="dialog" aria-modal="true" aria-labelledby="team-invite-title">
        <div className="member-modal-heading">
          <div>
            <span className="dashboard-eyebrow">GYM TEAM</span>
            <h2 id="team-invite-title">Invite a teammate</h2>
            <p>They’ll join <strong>{gymName}</strong> after accepting by email.</p>
          </div>
          <button className="member-modal-close" type="button" onClick={onClose} aria-label="Close form">×</button>
        </div>

        <form className="member-form" onSubmit={handleSubmit}>
          <label>
            <span>Name</span>
            <input name="name" type="text" maxLength={120} autoComplete="name" required />
          </label>
          <label>
            <span>Phone number</span>
            <input name="phone_number" type="tel" maxLength={30} autoComplete="tel" required />
          </label>
          <label className="team-invite-email">
            <span>Email address</span>
            <input name="email" type="email" maxLength={254} autoComplete="email" required />
          </label>
          <label className="team-invite-role">
            <span>Role</span>
            <select name="role" defaultValue="manager">
              <option value="manager">Manager</option>
              <option value="staff">Staff</option>
            </select>
          </label>
          {notice && (
            <FeedbackNotice type={notice.type} className="member-form-feedback" message={notice.message} />
          )}
          <div className="member-form-actions">
            <button className="member-cancel-button" type="button" onClick={onClose}>Cancel</button>
            <button className="member-submit-button" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Sending…' : 'Send invitation'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default TeamInviteForm
