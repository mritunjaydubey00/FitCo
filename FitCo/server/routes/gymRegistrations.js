import { Router } from 'express'
import { getSupabase } from '../supabase.js'

const router = Router()
const fieldLimits = {
  gym_name: 120,
  owner_name: 120,
  address: 500,
  phone: 30,
  email: 254,
}
const requiredFields = Object.keys(fieldLimits)

router.get('/gym-registrations', async (_request, response) => {
  try {
    const { data, error } = await getSupabase()
      .from('gym_registrations')
      .select('id, gym_name')
      .order('gym_name')

    if (error) {
      console.error('Supabase partner gym list failed:', error)
      return response.status(503).json({ error: 'Partner gyms are temporarily unavailable.' })
    }

    return response.json({ gyms: data })
  } catch (error) {
    console.error('Supabase partner gym list failed:', error)
    return response.status(503).json({ error: 'Partner gyms are temporarily unavailable.' })
  }
})

router.post('/gym-registrations', async (request, response) => {
  const body = request.body

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return response.status(400).json({ error: 'Please submit a valid registration form.' })
  }

  const values = {}
  const errors = []

  for (const field of requiredFields) {
    const value = body[field]

    if (typeof value !== 'string' || value.trim().length === 0) {
      errors.push(`${field} is required.`)
      continue
    }

    const normalized = value.trim()
    if (normalized.length > fieldLimits[field]) {
      errors.push(`${field} must be ${fieldLimits[field]} characters or fewer.`)
      continue
    }

    values[field] = normalized
  }

  if (errors.length > 0) {
    return response.status(400).json({ error: errors.join(' ') })
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    return response.status(400).json({ error: 'Please enter a valid email address.' })
  }

  if (!/^[\d+().\-\s]+$/.test(values.phone) || values.phone.replace(/\D/g, '').length < 7) {
    return response.status(400).json({ error: 'Please enter a valid phone number.' })
  }

  try {
    const { error } = await getSupabase()
      .from('gym_registrations')
      .insert(values)

    if (error) {
      console.error('Supabase gym registration insert failed:', error)
      return response.status(500).json({ error: 'We could not save your registration. Please try again.' })
    }

    return response.status(201).json({ message: 'Your gym registration has been received.' })
  } catch (error) {
    console.error('Supabase gym registration insert failed:', error)
    return response.status(503).json({
      error: 'Gym registration storage is unavailable. Your details have not been saved.',
    })
  }
})

router.get('/gym-registrations/:id', async (request, response) => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(request.params.id)) {
    return response.status(400).json({ error: 'Please provide a valid gym ID.' })
  }

  try {
    const { data, error } = await getSupabase()
      .from('gym_registrations')
      .select('id, gym_name')
      .eq('id', request.params.id)
      .maybeSingle()

    if (error) {
      console.error('Supabase gym lookup failed:', error)
      return response.status(500).json({ error: 'We could not load this gym. Please try again.' })
    }

    if (!data) {
      return response.status(404).json({ error: 'The requested gym was not found.' })
    }

    return response.json(data)
  } catch (error) {
    console.error('Supabase gym lookup failed:', error)
    return response.status(503).json({
      error: 'Gym registration storage is unavailable. Please try again later.',
    })
  }
})

export default router
