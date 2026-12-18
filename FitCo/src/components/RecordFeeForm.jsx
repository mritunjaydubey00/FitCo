import { useState } from 'react'
import FeedbackNotice from './FeedbackNotice.jsx'
import logClientError from '../utils/logClientError.js'

function getLocalDate() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

function RecordFeeForm({ accessToken, onClose, onSaved }) {
  const [notice, setNotice] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setNotice(null)
    setIsSubmitting(true)

    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())

    try {
      const response = await fetch('/api/fees', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken || ''}`,
        },
        body: JSON.stringify(values),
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

      if (typeof result?.message !== 'string') {
        throw new Error(`The fee service returned an invalid response (HTTP ${response.status}).`)
      }

      onSaved(result.message)
    } catch (error) {
      logClientError('Membership fee creation failed', error)
      setNotice({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to contact the fee service.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fee-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="fee-modal" role="dialog" aria-modal="true" aria-labelledby="fee-form-title">
        <div className="fee-modal-heading">
          <div>
            <span className="dashboard-eyebrow">MEMBERSHIP BILLING</span>
            <h2 id="fee-form-title">Record a fee</h2>
            <p>This records an amount due; it does not charge the member.</p>
          </div>
          <button className="fee-modal-close" type="button" onClick={onClose} aria-label="Close form">
            ×
          </button>
        </div>

        <form className="fee-form" onSubmit={handleSubmit}>
          <label>
            <span>Member email</span>
            <input name="email" type="email" maxLength={254} autoComplete="email" required />
          </label>
          <label>
            <span>Amount (gym currency)</span>
            <input name="amount" type="number" min="0.01" max="99999999.99" step="0.01" required />
          </label>
          <label>
            <span>Due date</span>
            <input name="due_date" type="date" defaultValue={getLocalDate()} required />
          </label>

          {notice && <FeedbackNotice type={notice.type} message={notice.message} />}
          <div className="fee-form-actions">
            <button className="member-cancel-button" type="button" onClick={onClose}>Cancel</button>
            <button className="member-submit-button" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Record unpaid fee'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default RecordFeeForm
