import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey)

export const supabase = supabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null

export function getRoleDestination(role) {
  const destinations = {
    member: '/member',
    gym_owner: '/dashboard',
    manager: '/gym/manager',
    staff: '/gym/staff',
  }

  return destinations[role] || '/login'
}
