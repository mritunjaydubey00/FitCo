import { Router } from 'express'
import { getSupabase } from '../supabase.js'
import { requireAuth, requireRoles } from '../middleware/requireAuth.js'

const router = Router()
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const genderOptions = new Set(['Female', 'Male', 'Non-binary', 'Other', 'Prefer not to say'])

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function getPlanEndDate(startDate, durationMonths) {
  const date = new Date(`${startDate}T00:00:00.000Z`)
  const day = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + durationMonths)
  date.setUTCDate(Math.min(day, new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()))
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

router.post('/members', requireAuth, requireRoles('gym_owner', 'manager'), async (request, response) => {
  const body = request.body

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return response.status(400).json({ error: 'Please submit a valid member form.' })
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const phone = typeof body.phone_number === 'string' ? body.phone_number.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const age = Number(body.age)
  const planAmount = Number(body.plan_amount)
  const durationMonths = Number(body.plan_duration_months)
  const startDate = body.plan_start_date
  const gender = body.gender
  const gymId = body.gym_id

  if (!request.auth.profile.gym_id || request.auth.profile.gym_id !== gymId) {
    return response.status(403).json({ error: 'You can only add members to your assigned gym.' })
  }

  if (!uuidPattern.test(String(gymId || ''))) {
    return response.status(400).json({ error: 'A valid gym context is required to add a member.' })
  }

  if (name.length === 0 || name.length > 120) {
    return response.status(400).json({ error: 'Member name is required and must be 120 characters or fewer.' })
  }

  if (!/^[\d+().\-\s]+$/.test(phone) || phone.replace(/\D/g, '').length < 7 || phone.length > 30) {
    return response.status(400).json({ error: 'Please enter a valid phone number.' })
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response.status(400).json({ error: 'Please enter a valid email address.' })
  }

  if (!Number.isInteger(age) || age < 1 || age > 120) {
    return response.status(400).json({ error: 'Age must be a whole number between 1 and 120.' })
  }

  if (typeof gender !== 'string' || !genderOptions.has(gender)) {
    return response.status(400).json({ error: 'Please select a valid gender option.' })
  }

  if (!Number.isFinite(planAmount) || planAmount < 0 || planAmount > 99999999.99) {
    return response.status(400).json({ error: 'Plan amount must be a non-negative amount.' })
  }

  if (!isValidDate(startDate)) {
    return response.status(400).json({ error: 'Please provide a valid plan start date.' })
  }

  if (!Number.isInteger(durationMonths) || durationMonths < 1 || durationMonths > 120) {
    return response.status(400).json({ error: 'Plan duration must be between 1 and 120 months.' })
  }

  try {
    const supabase = getSupabase()
    const { data: gym, error: gymError } = await supabase
      .from('gym_registrations')
      .select('id, gym_name')
      .eq('id', gymId)
      .maybeSingle()

    if (gymError) {
      console.error('Supabase member gym lookup failed:', gymError)
      return response.status(500).json({ error: 'We could not verify this gym. Please try again.' })
    }

    if (!gym) {
      return response.status(404).json({ error: 'The selected gym was not found.' })
    }

    const { data: member, error: memberError } = await supabase
      .from('members')
      .insert({
        name,
        phone_number: phone,
        email,
        gym_id: gym.id,
        gym_name: gym.gym_name,
        age,
        gender,
        plan_amount: planAmount,
        plan_start_date: startDate,
        plan_end_date: getPlanEndDate(startDate, durationMonths),
        plan_duration_months: durationMonths,
      })
      .select('id')
      .single()

    if (memberError) {
      console.error('Supabase member insert failed:', memberError)
      if (memberError.code === '23505') {
        return response.status(409).json({ error: 'This email is already registered as a member of this gym.' })
      }

      return response.status(500).json({ error: 'We could not save this member. Please try again.' })
    }

    const { data: existingUser, error: userLookupError } = await supabase
      .from('users')
      .select('id, role')
      .eq('email', email.toLowerCase())
      .maybeSingle()

    if (userLookupError) {
      console.error('Supabase member account lookup failed:', userLookupError)
      return response.status(201).json({
        message: 'Member added, but their FitCo account could not be linked. Contact support to complete the account setup.',
        warning: true,
        member_id: member.id,
      })
    }

    if (existingUser) {
      if (existingUser.role !== 'member') {
        return response.status(201).json({
          message: 'Member added, but the email belongs to a non-member account and was not linked.',
          warning: true,
          member_id: member.id,
        })
      }

      const { error: linkError } = await supabase
        .from('users')
        .update({
          gym_id: gym.id,
          gym_name: gym.gym_name,
          member_id: member.id,
        })
        .eq('id', existingUser.id)
        .select('id')
        .single()

      if (linkError) {
        console.error('Supabase member account link failed:', linkError)
        return response.status(201).json({
          message: 'Member added, but their FitCo account could not be linked.',
          warning: true,
          member_id: member.id,
        })
      }

      return response.status(201).json({
        message: 'Member added and linked to their existing FitCo account.',
        member_id: member.id,
      })
    }

    const { data: invite, error: inviteError } = await supabase.auth.admin.inviteUserByEmail(email, {
      data: { full_name: name, phone_number: phone },
      redirectTo: `${process.env.APP_URL || 'http://localhost:5173'}/accept-invite`,
    })

    if (inviteError || !invite.user) {
      console.error('Supabase member invitation failed:', inviteError)
      return response.status(201).json({
        message: 'Member added, but the invitation email could not be sent. Check Supabase email delivery before inviting them again.',
        warning: true,
        member_id: member.id,
      })
    }

    const { error: linkError } = await supabase
      .from('users')
      .update({
        gym_id: gym.id,
        gym_name: gym.gym_name,
        member_id: member.id,
      })
      .eq('id', invite.user.id)
      .select('id')
      .single()

    if (linkError) {
      console.error('Supabase invited member profile link failed:', linkError)
      return response.status(201).json({
        message: 'Member was added and invited, but their FitCo profile could not be linked automatically.',
        warning: true,
        member_id: member.id,
      })
    }

    return response.status(201).json({
      message: 'Member added and an account invitation has been emailed.',
      member_id: member.id,
    })
  } catch (error) {
    console.error('Supabase member insert failed:', error)
    return response.status(503).json({
      error: 'Member storage is unavailable. The member has not been saved.',
    })
  }
})

export default router
