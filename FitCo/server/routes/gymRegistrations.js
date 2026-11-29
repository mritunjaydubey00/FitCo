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

export default router
