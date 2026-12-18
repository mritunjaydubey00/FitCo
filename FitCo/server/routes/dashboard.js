import { Router } from 'express'
import { getSupabase } from '../supabase.js'
import { requireAuth, requireRoles } from '../middleware/requireAuth.js'

const router = Router()
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

router.get('/dashboard', requireAuth, requireRoles('gym_owner', 'manager'), async (request, response) => {
  const gymId = request.auth.profile.gym_id

  if (!gymId) {
    return response.status(403).json({ error: 'Your account is not linked to a gym.' })
  }

  try {
    const supabase = getSupabase()
    const [{ data: metrics, error: metricsError }, { data: fees, error: feesError }] = await Promise.all([
      supabase.rpc('get_gym_dashboard_metrics', { p_gym_id: gymId }),
      supabase
        .from('membership_fees')
        .select('id, amount, due_date, member:members!inner(name, gym_id)')
        .eq('member.gym_id', gymId)
        .is('paid_at', null)
        .order('due_date', { ascending: true })
        .limit(20),
    ])

    if (metricsError) {
      console.error('Supabase gym dashboard metrics failed:', metricsError)
      return response.status(503).json({
        error: 'Dashboard data is unavailable. Apply the latest FitCo database migration and try again.',
      })
    }

    if (feesError) {
      console.error('Supabase outstanding membership fees lookup failed:', feesError)
      return response.status(503).json({ error: 'Outstanding fees could not be loaded. Please try again.' })
    }

    if (!Array.isArray(metrics) || metrics.length !== 12) {
      throw new Error('The dashboard metrics function returned an invalid result.')
    }

    const firstMonth = metrics[0]
    return response.json({
      totalMembers: Number(firstMonth.total_members),
      joinedThisMonth: Number(firstMonth.joined_this_month),
      feesDueSoon: Number(firstMonth.fees_due_soon),
      overdueFees: Number(firstMonth.overdue_fees),
      monthlyJoins: metrics.map((month) => ({
        month: month.month_start,
        count: Number(month.month_joins),
      })),
      outstandingFees: fees.map((fee) => ({
        id: fee.id,
        memberName: fee.member.name,
        amount: Number(fee.amount),
        dueDate: fee.due_date,
      })),
    })
  } catch (error) {
    console.error('Supabase gym dashboard lookup failed:', error)
    return response.status(503).json({ error: 'Dashboard data is temporarily unavailable. Please try again.' })
  }
})

router.post('/fees', requireAuth, requireRoles('gym_owner', 'manager'), async (request, response) => {
  const body = request.body
  const email = typeof body?.email === 'string' ? body.email.trim() : ''
  const amountText =
    typeof body?.amount === 'string'
      ? body.amount.trim()
      : typeof body?.amount === 'number'
        ? String(body.amount)
        : ''
  const dueDate = body?.due_date
  const amountPattern = /^\d{1,8}(?:\.\d{1,2})?$/
  const gymId = request.auth.profile.gym_id

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return response.status(400).json({ error: 'Please submit a valid fee form.' })
  }

  if (!gymId) {
    return response.status(403).json({ error: 'Your account is not linked to a gym.' })
  }

  if (email.length > 254 || !emailPattern.test(email)) {
    return response.status(400).json({ error: 'Please enter a valid member email address.' })
  }

  if (!amountPattern.test(amountText) || Number(amountText) <= 0) {
    return response.status(400).json({ error: 'Fee amount must be greater than zero and have at most two decimal places.' })
  }

  if (!isValidDate(dueDate)) {
    return response.status(400).json({ error: 'Please provide a valid fee due date.' })
  }

  try {
    const supabase = getSupabase()
    const escapedEmail = email.replace(/[\\%_]/g, '\\$&')
    const { data: member, error: memberError } = await supabase
      .from('members')
      .select('id')
      .eq('gym_id', gymId)
      .ilike('email', escapedEmail)
      .maybeSingle()

    if (memberError) {
      console.error('Supabase fee member lookup failed:', memberError)
      return response.status(503).json({ error: 'The member could not be verified. Please try again.' })
    }

    if (!member) {
      return response.status(404).json({ error: 'No member with that email was found in your gym.' })
    }

    const { error: feeError } = await supabase
      .from('membership_fees')
      .insert({
        member_id: member.id,
        amount: Number(amountText),
        due_date: dueDate,
      })

    if (feeError) {
      console.error('Supabase membership fee insert failed:', feeError)
      return response.status(500).json({ error: 'The fee could not be recorded. Please try again.' })
    }

    return response.status(201).json({ message: 'Unpaid fee recorded.' })
  } catch (error) {
    console.error('Supabase membership fee insert failed:', error)
    return response.status(503).json({ error: 'Fee tracking is temporarily unavailable. Please try again.' })
  }
})

router.post('/fees/:id/mark-paid', requireAuth, requireRoles('gym_owner', 'manager'), async (request, response) => {
  const gymId = request.auth.profile.gym_id

  if (!uuidPattern.test(request.params.id)) {
    return response.status(400).json({ error: 'Please provide a valid fee ID.' })
  }

  if (!gymId) {
    return response.status(403).json({ error: 'Your account is not linked to a gym.' })
  }

  try {
    const supabase = getSupabase()
    const { data: fee, error: feeLookupError } = await supabase
      .from('membership_fees')
      .select('id, paid_at, member:members!inner(gym_id)')
      .eq('id', request.params.id)
      .eq('member.gym_id', gymId)
      .maybeSingle()

    if (feeLookupError) {
      console.error('Supabase membership fee lookup failed:', feeLookupError)
      return response.status(503).json({ error: 'The fee could not be verified. Please try again.' })
    }

    if (!fee) {
      return response.status(404).json({ error: 'The fee was not found in your gym.' })
    }

    if (fee.paid_at) {
      return response.status(409).json({ error: 'This fee has already been marked as paid.' })
    }

    const { data: updatedFee, error: updateError } = await supabase
      .from('membership_fees')
      .update({ paid_at: new Date().toISOString() })
      .eq('id', fee.id)
      .is('paid_at', null)
      .select('id')
      .maybeSingle()

    if (updateError) {
      console.error('Supabase membership fee payment update failed:', updateError)
      return response.status(500).json({ error: 'The payment could not be recorded. Please try again.' })
    }

    if (!updatedFee) {
      return response.status(409).json({ error: 'This fee was updated by another request. Refresh and try again.' })
    }

    return response.json({ message: 'Payment recorded.' })
  } catch (error) {
    console.error('Supabase membership fee payment update failed:', error)
    return response.status(503).json({ error: 'Fee tracking is temporarily unavailable. Please try again.' })
  }
})

export default router
