import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import FeedbackNotice from './FeedbackNotice.jsx'
import logClientError from '../utils/logClientError.js'
import './AddMemberForm.css'

const planDurations = [
  { value: 1, label: '1 month' },
  { value: 3, label: '3 months' },
  { value: 6, label: '6 months' },
  { value: 12, label: '12 months' },
]

function getLocalDate() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

function AddMemberForm({ gymId, isGymContextReady, isGymContextLoading, gymName, onClose, onMemberAdded }) {
  const { session } = useAuth()
  const [notice, setNotice] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setNotice(null)
    setIsSubmitting(true)

    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())
    const payload = {
      ...values,
      age: Number(values.age),
      plan_amount: Number(values.plan_amount),
      plan_duration_months: Number(values.plan_duration_months),
      gym_id: gymId,
    }

    try {
      const response = await fetch('/api/members', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify(payload),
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
        throw new Error(
          result?.error ||
            `The member service returned an unexpected response (HTTP ${response.status}).`,
        )
      }

      if (typeof result?.message !== 'string') {
        throw new Error(`The member service returned an invalid response (HTTP ${response.status}).`)
      }

      setNotice({ type: result.warning ? 'warning' : 'success', message: result.message })
      onMemberAdded?.()
      form.reset()
    } catch (error) {
      logClientError('Member creation failed', error)
      setNotice({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to contact the member service.',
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
      <section
        className="member-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-form-title"
      >
        <div className="member-modal-heading">
          <div>
            <span className="dashboard-eyebrow">NEW MEMBERSHIP</span>
            <h2 id="member-form-title">Add a member</h2>
            <p>Adding a member to <strong>{gymName}</strong></p>
          </div>
          <button className="member-modal-close" type="button" onClick={onClose} aria-label="Close form">
            ×
          </button>
        </div>

        <form className="member-form" onSubmit={handleSubmit}>
          <label>
            <span>Member’s name</span>
            <input name="name" type="text" maxLength={120} autoComplete="name" required />
          </label>
          <label>
            <span>Phone number</span>
            <input name="phone_number" type="tel" maxLength={30} autoComplete="tel" required />
          </label>
          <label>
            <span>Email address</span>
            <input name="email" type="email" maxLength={254} autoComplete="email" required />
          </label>
          <label>
            <span>Age</span>
            <input name="age" type="number" min="1" max="120" step="1" required />
          </label>
          <label>
            <span>Gender</span>
            <select name="gender" defaultValue="" required>
              <option value="" disabled>Select gender</option>
              <option>Female</option>
              <option>Male</option>
              <option>Non-binary</option>
              <option>Other</option>
              <option>Prefer not to say</option>
            </select>
          </label>
          <label>
            <span>Plan amount</span>
            <input name="plan_amount" type="number" min="0" max="99999999.99" step="0.01" required />
          </label>
          <label>
            <span>Plan starting date</span>
            <input name="plan_start_date" type="date" defaultValue={getLocalDate()} required />
          </label>
          <label>
            <span>Plan duration</span>
            <select name="plan_duration_months" defaultValue="1" required>
              {planDurations.map((duration) => (
                <option key={duration.value} value={duration.value}>{duration.label}</option>
              ))}
            </select>
          </label>

          <p className="member-form-hint">
            Plan end date is calculated from the start date and selected duration.
          </p>
          {!gymId ? (
            <FeedbackNotice
              type="error"
              className="member-form-feedback"
              message="This dashboard has no gym context. Open it using the dashboard link provided after gym registration."
            />
          ) : isGymContextLoading ? (
            <p className="member-form-hint" role="status">Verifying gym…</p>
          ) : !isGymContextReady ? (
            <FeedbackNotice
              type="error"
              className="member-form-feedback"
              message="This gym could not be verified. Reload the dashboard from your gym’s registration link."
            />
          ) : null}
          {notice && (
            <FeedbackNotice type={notice.type} className="member-form-feedback" message={notice.message} />
          )}
          <div className="member-form-actions">
            <button className="member-cancel-button" type="button" onClick={onClose}>Cancel</button>
            <button className="member-submit-button" type="submit" disabled={isSubmitting || isGymContextLoading || !isGymContextReady}>
              {isSubmitting ? 'Saving…' : isGymContextReady ? 'Add member' : 'Gym context required'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default AddMemberForm
