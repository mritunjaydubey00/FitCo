import { createClient } from '@supabase/supabase-js'

let client

export function getSupabase() {
  if (client) return client

  const url = process.env.SUPABASE_URL
  const secretKey = process.env.SUPABASE_SECRET_KEY

  if (!url || !secretKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be configured.')
  }

  if (secretKey.startsWith('sb_publishable_')) {
    throw new Error('SUPABASE_SECRET_KEY contains a publishable key. Use the project secret key on the server.')
  }

  if (secretKey.startsWith('sb_') && !secretKey.startsWith('sb_secret_')) {
    throw new Error('SUPABASE_SECRET_KEY must use a server secret key, not a publishable key.')
  }

  client = createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  return client
}
