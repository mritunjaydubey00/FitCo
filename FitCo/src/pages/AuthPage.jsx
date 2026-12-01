import { useEffect, useState } from 'react'
import { getRoleDestination, supabase, supabaseConfigured } from '../auth/supabaseClient.js'
import { useAuth } from '../auth/AuthContext.jsx'
import FeedbackNotice from '../components/FeedbackNotice.jsx'
import logClientError from '../utils/logClientError.js'
import './AuthPage.css'

function AuthPage({ mode }) {
  const isSignup = mode === 'signup'
  const { profile, refreshProfile, session } = useAuth()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState(() => new URLSearchParams(window.location.search).get('role') === 'gym_owner' ? 'gym_owner' : 'member')
  const [preferredGymId, setPreferredGymId] = useState('')
  const [gyms, setGyms] = useState([])
  const [isLoadingGyms, setIsLoadingGyms] = useState(() => isSignup && role === 'member')
  const [notice, setNotice] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isSignup || role !== 'member') return undefined

    let active = true
    fetch('/api/gym-registrations')
      .then(async (response) => {
        const result = await response.json()
        if (!response.ok) throw new Error(result?.error || 'Partner gyms are unavailable.')
        if (active) setGyms(result.gyms)
      })
      .catch((error) => {
        logClientError('Partner gym list failed', error)
        if (active) setNotice({ type: 'error', message: error instanceof Error ? error.message : 'Unable to load partner gyms.' })
      })
      .finally(() => {
        if (active) setIsLoadingGyms(false)
      })

    return () => {
      active = false
    }
  }, [isSignup, role])

  useEffect(() => {
    if (!profile || !session?.user?.email_confirmed_at) return
    window.location.replace(getRoleDestination(profile.role))
  }, [profile, session])

  async function handleSubmit(event) {
    event.preventDefault()
    setNotice(null)
    setIsSubmitting(true)

    try {
      if (!supabase) throw new Error('Authentication is not configured. Add the VITE Supabase URL and publishable key to FitCo/.env.')

      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: name.trim(),
              phone_number: phone.trim(),
              signup_role: role,
              ...(role === 'member' && preferredGymId ? { preferred_gym_id: preferredGymId } : {}),
            },
          },
        })

        if (error) throw error
        if (data.session) {
          const { profile: userProfile, error: profileLoadError } = await refreshProfile(data.user.id)
          if (profileLoadError || !userProfile) throw new Error(profileLoadError || 'Your FitCo profile is unavailable.')
          window.location.replace(getRoleDestination(userProfile.role))
          return
        }

        setNotice({
          type: 'success',
          message: role === 'gym_owner'
            ? 'Check your email to confirm the account. Use the same email address you entered when registering your gym.'
            : 'Check your email to confirm your FitCo account.',
        })
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (error) throw error
        if (!data.user.email_confirmed_at && !data.user.confirmed_at) {
          setNotice({ type: 'error', message: 'Please confirm your email address before signing in.' })
          return
        }
        const { profile: userProfile, error: profileLoadError } = await refreshProfile(data.user.id)
        if (profileLoadError || !userProfile) throw new Error(profileLoadError || 'Your FitCo profile is unavailable.')
        window.location.replace(getRoleDestination(userProfile.role))
      }
    } catch (error) {
      logClientError(isSignup ? 'Account signup failed' : 'Account sign-in failed', error)
      setNotice({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to complete your request.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <a className="auth-brand" href="/">FitCo</a>
        <span className="auth-eyebrow">{isSignup ? 'JOIN FITCO' : 'WELCOME BACK'}</span>
        <h1 id="auth-title">{isSignup ? 'Create your account' : 'Sign in to FitCo'}</h1>
        <p className="auth-subtitle">
          {isSignup ? 'One account for your fitness community.' : 'Continue to your FitCo account.'}
        </p>

        {!supabaseConfigured && (
          <FeedbackNotice
            type="error"
            className="auth-feedback"
            message="Authentication needs VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in FitCo/.env."
          />
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup && (
            <>
              <label>
                <span>Full name</span>
                <input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} autoComplete="name" required />
              </label>
              <label>
                <span>Phone number</span>
                <input value={phone} onChange={(event) => setPhone(event.target.value)} type="tel" maxLength={30} autoComplete="tel" required />
              </label>
              <label>
                <span>Account type</span>
                <select
                  value={role}
                  onChange={(event) => {
                    setRole(event.target.value)
                    setIsLoadingGyms(event.target.value === 'member')
                  }}
                >
                  <option value="member">Member</option>
                  <option value="gym_owner">Gym Owner</option>
                </select>
              </label>
              {role === 'member' ? (
                <label>
                  <span>Preferred partner gym <small>(optional)</small></span>
                  <select value={preferredGymId} onChange={(event) => setPreferredGymId(event.target.value)} disabled={isLoadingGyms}>
                    <option value="">I’ll choose later</option>
                    {gyms.map((gym) => <option value={gym.id} key={gym.id}>{gym.gym_name}</option>)}
                  </select>
                </label>
              ) : (
                <p className="auth-help">
                  Register your gym first, then sign up with the same email address used on the gym registration.
                </p>
              )}
            </>
          )}
          <label>
            <span>Email address</span>
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" maxLength={254} autoComplete="email" required />
          </label>
          <label>
            <span>Password</span>
            <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={8} autoComplete={isSignup ? 'new-password' : 'current-password'} required />
          </label>
          {notice && <FeedbackNotice type={notice.type} className="auth-feedback" message={notice.message} />}
          <button type="submit" disabled={isSubmitting || !supabaseConfigured}>
            {isSubmitting ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          {isSignup ? 'Already have an account?' : 'New to FitCo?'}{' '}
          <a href={isSignup ? '/login' : '/signup'}>{isSignup ? 'Sign in' : 'Create an account'}</a>
        </p>
      </section>
    </main>
  )
}

export default AuthPage
