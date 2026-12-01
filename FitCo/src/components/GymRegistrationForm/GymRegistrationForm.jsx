import { useState } from 'react'
import './GymRegistrationForm.css'

function GymRegistrationForm() {
  const [notice, setNotice] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setNotice(null)
    setIsSubmitting(true)

    const form = event.currentTarget
    const formData = new FormData(form)
    const payload = Object.fromEntries(formData.entries())

    try {
      const response = await fetch('/api/gym-registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
            `The registration server returned an unexpected response (HTTP ${response.status}). Check that the API and database are configured.`,
        )
      }

      if (typeof result?.message !== 'string') {
        throw new Error(
          `The registration server returned an empty or invalid response (HTTP ${response.status}). Please check the API server and try again.`,
        )
      }

      setNotice({
        type: 'success',
        message: result.message,
        gymId: typeof result.gym_id === 'string' ? result.gym_id : null,
      })
      form.reset()
    } catch (error) {
      setNotice({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to contact the registration server. Please try again.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section
      className="registration-form-card"
      id="gym-registration-form"
      aria-labelledby="form-title"
    >
      <div className="registration-form-heading">
        <span className="registration-form-step">LET’S GET YOU STARTED</span>
        <h2 id="form-title">Register your gym</h2>
        <p>Share a few details. We’ll take it from here.</p>
      </div>

      <form className="row g-3" onSubmit={handleSubmit}>
        <div className="col-12 col-sm-6">
          <label className="form-label" htmlFor="gym-name">Gym name</label>
          <input
            className="form-control"
            id="gym-name"
            name="gym_name"
            type="text"
            placeholder="e.g. Northside Fitness"
            autoComplete="organization"
            maxLength={120}
            required
          />
        </div>

        <div className="col-12 col-sm-6">
          <label className="form-label" htmlFor="owner-name">Gym owner’s name</label>
          <input
            className="form-control"
            id="owner-name"
            name="owner_name"
            type="text"
            placeholder="e.g. Alex Morgan"
            autoComplete="name"
            maxLength={120}
            required
          />
        </div>

        <div className="col-12">
          <label className="form-label" htmlFor="gym-address">Gym address</label>
          <textarea
            className="form-control"
            id="gym-address"
            name="address"
            placeholder="Street address, city, state and ZIP code"
            autoComplete="street-address"
            rows={3}
            maxLength={500}
            required
          />
        </div>

        <div className="col-12 col-md-6">
          <label className="form-label" htmlFor="phone-number">Phone number</label>
          <input
            className="form-control"
            id="phone-number"
            name="phone"
            type="tel"
            placeholder="+1 (555) 000-0000"
            autoComplete="tel"
            maxLength={30}
            required
          />
        </div>

        <div className="col-12 col-md-6">
          <label className="form-label" htmlFor="email-address">Email address</label>
          <input
            className="form-control"
            id="email-address"
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            maxLength={254}
            required
          />
        </div>

        <div className="col-12">
          <p className="registration-privacy-note">
            Your information will only be used to set up your gym profile.
          </p>
        </div>
        <div className="col-12">
          <button
            className="btn btn-success w-100 registration-submit physical-button"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Submitting…' : 'Register your gym'}
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M4 10h12m-5-5 5 5-5 5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        <div className="col-12">
          <p
            className={`registration-form-notice ${notice ? `is-${notice.type}` : ''}`}
            role={notice?.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            {notice?.message}
          </p>
          {notice?.type === 'success' && notice.gymId && (
            <p className="registration-dashboard-link">
              <a href={`/dashboard?gym_id=${encodeURIComponent(notice.gymId)}`}>
                Open your gym dashboard
              </a>
            </p>
          )}
        </div>
      </form>
    </section>
  )
}

export default GymRegistrationForm
