import { Router } from 'express'
import { requireAuth, requireRoles } from '../middleware/requireAuth.js'
import { getSupabase } from '../supabase.js'

const router = Router()

router.post('/team-invitations', requireAuth, requireRoles('gym_owner'), async (request, response) => {
  const body = request.body
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const phone = typeof body?.phone_number === 'string' ? body.phone_number.trim() : ''
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const role = body?.role
  const { gym_id: gymId, gym_name: gymName } = request.auth.profile

  if (!gymId || !gymName) {
    return response.status(403).json({ error: 'Your FitCo profile is not linked to a gym.' })
  }

  if (name.length === 0 || name.length > 120) {
    return response.status(400).json({ error: 'Name is required and must be 120 characters or fewer.' })
  }

  if (!/^[\d+().\-\s]+$/.test(phone) || phone.replace(/\D/g, '').length < 7 || phone.length > 30) {
    return response.status(400).json({ error: 'Please enter a valid phone number.' })
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return response.status(400).json({ error: 'Please enter a valid email address.' })
  }

  if (role !== 'manager' && role !== 'staff') {
    return response.status(400).json({ error: 'Only Manager or Staff roles can be invited here.' })
  }

  try {
    const supabase = getSupabase()
    const { data: existingUser, error: lookupError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .maybeSingle()

    if (lookupError) {
      console.error('Supabase team invitation account lookup failed:', lookupError)
      return response.status(503).json({ error: 'We could not verify this email address.' })
    }

    if (existingUser) {
      return response.status(409).json({ error: 'A FitCo account already uses this email address.' })
    }

    const { data: invitation, error: inviteError } = await supabase.auth.admin.inviteUserByEmail(email, {
      data: { full_name: name, phone_number: phone },
      redirectTo: `${process.env.APP_URL || 'http://localhost:5173'}/accept-invite`,
    })

    if (inviteError || !invitation.user) {
      console.error('Supabase team invitation failed:', inviteError)
      return response.status(503).json({
        error: 'The invitation email could not be sent. Check Supabase email delivery and try again.',
      })
    }

    const { data: invitedProfile, error: profileError } = await supabase
      .from('users')
      .update({ role, gym_id: gymId, gym_name: gymName, member_id: null, preferred_gym_id: null })
      .eq('id', invitation.user.id)
      .select('id')
      .maybeSingle()

    if (profileError || !invitedProfile) {
      console.error('Supabase invited team profile update failed:', profileError)
      return response.status(503).json({
        error: 'The invitation was sent, but the role could not be assigned. Contact support before resending.',
      })
    }

    return response.status(201).json({
      message: `Invitation sent to ${email} as ${role}.`,
    })
  } catch (error) {
    console.error('Supabase team invitation failed:', error)
    return response.status(503).json({ error: 'Team invitations are temporarily unavailable.' })
  }
})

export default router
