import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AuthContext } from './AuthContext.jsx'
import { supabase, supabaseConfigured } from './supabaseClient.js'
import logClientError from '../utils/logClientError.js'

const profileColumns = 'id,name,phone_number,email,role,gym_name,gym_id,preferred_gym_id,member_id,platform_joining_date'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authLoading, setAuthLoading] = useState(supabaseConfigured)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const profileRequestId = useRef(0)
  const currentUserId = useRef(null)
  const authRequestId = useRef(0)

  const refreshProfile = useCallback(async (userId = currentUserId.current) => {
    if (!supabase || !userId) {
      return { profile: null, error: null }
    }

    const requestId = ++profileRequestId.current
    setProfileLoading(true)
    setProfileError('')

    try {
      const { data, error } = await supabase
        .from('users')
        .select(profileColumns)
        .eq('id', userId)
        .maybeSingle()

      if (error) throw error
      if (!data) throw new Error('Your FitCo profile is not ready yet. Confirm your email and try signing in again.')
      if (requestId === profileRequestId.current) setProfile(data)
      return { profile: data, error: null }
    } catch (error) {
      logClientError('Profile lookup failed', error)
      const message = error instanceof Error ? error.message : 'Unable to load your FitCo profile.'
      if (requestId === profileRequestId.current) {
        setProfile(null)
        setProfileError(message)
      }
      return { profile: null, error: message }
    } finally {
      if (requestId === profileRequestId.current) setProfileLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!supabase) return undefined

    const requestId = ++authRequestId.current
    const isCurrentRequest = () => authRequestId.current === requestId

    function applySession(nextSession) {
      const nextUserId = nextSession?.user?.id || null

      if (nextUserId !== currentUserId.current) {
        currentUserId.current = nextUserId
        profileRequestId.current += 1
        setProfile(null)
        setProfileError('')
        setProfileLoading(Boolean(nextUserId))
        if (nextUserId) refreshProfile(nextUserId)
      }

      setSession(nextSession)
      setAuthLoading(false)
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isCurrentRequest()) applySession(nextSession)
    })

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!isCurrentRequest()) return
        if (error) setProfileError(error.message)
        applySession(data.session)
      })
      .catch((error) => {
        if (!isCurrentRequest()) return
        logClientError('Session lookup failed', error)
        setProfileError(error instanceof Error ? error.message : 'Unable to load your session.')
        setAuthLoading(false)
      })

    return () => {
      authRequestId.current += 1
      subscription.unsubscribe()
    }
  }, [refreshProfile])

  const value = useMemo(() => ({
    session,
    profile,
    isLoading: authLoading || profileLoading,
    profileError,
    refreshProfile,
    signOut: async () => {
      if (!supabase) return
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      currentUserId.current = null
      profileRequestId.current += 1
      setSession(null)
      setProfile(null)
      setProfileError('')
      setProfileLoading(false)
    },
  }), [session, profile, authLoading, profileLoading, profileError, refreshProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
