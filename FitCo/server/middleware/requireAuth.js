import { getSupabase } from '../supabase.js'

export async function requireAuth(request, response, next) {
  const authorization = request.get('authorization') || ''
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1]

  if (!token) {
    return response.status(401).json({ error: 'Please sign in to continue.' })
  }

  try {
    const supabase = getSupabase()
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
      if (authError) console.error('Supabase access-token verification failed:', authError)
      return response.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' })
    }

    if (!user.email_confirmed_at && !user.confirmed_at) {
      return response.status(403).json({ error: 'Please confirm your email address before using FitCo.' })
    }

    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('id, name, email, role, gym_id, gym_name')
      .eq('id', user.id)
      .maybeSingle()

    if (profileError) {
      console.error('Supabase authenticated profile lookup failed:', profileError)
      return response.status(503).json({ error: 'Your FitCo profile could not be loaded.' })
    }

    if (!profile) {
      return response.status(403).json({ error: 'Your FitCo profile is not available yet.' })
    }

    request.auth = { user, profile }
    return next()
  } catch (error) {
    console.error('Supabase authentication check failed:', error)
    return response.status(503).json({ error: 'Authentication is temporarily unavailable.' })
  }
}

export function requireRoles(...roles) {
  return (request, response, next) => {
    if (!request.auth || !roles.includes(request.auth.profile.role)) {
      return response.status(403).json({ error: 'You do not have permission to perform this action.' })
    }

    return next()
  }
}
