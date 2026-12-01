import 'dotenv/config'
import express from 'express'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getSupabase } from './supabase.js'
import gymRegistrationsRouter from './routes/gymRegistrations.js'
import membersRouter from './routes/members.js'
import teamInvitationsRouter from './routes/teamInvitations.js'

const currentDirectory = path.dirname(fileURLToPath(import.meta.url))
const projectDirectory = path.resolve(currentDirectory, '..')
const distDirectory = path.join(projectDirectory, 'dist')
const indexFile = path.join(distDirectory, 'index.html')
const port = Number(process.env.PORT || 3001)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.')
}

const app = express()

app.disable('x-powered-by')
app.use('/api', (request, response, next) => {
  const sendJson = response.json.bind(response)
  response.json = (body) => {
    if (response.statusCode >= 400 && typeof body?.error === 'string') {
      console.error(`[FitCo API] ${request.method} ${response.statusCode}: ${body.error}`)
    }

    return sendJson(body)
  }
  next()
})
app.use(express.json({ limit: '10kb' }))

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.get('/api/health/storage', async (_request, response) => {
  try {
    const { error } = await getSupabase()
      .from('gym_registrations')
      .select('id')
      .limit(0)

    if (!error) {
      return response.json({ status: 'ok', detail: 'Supabase and gym_registrations are reachable.' })
    }

    console.error('Supabase readiness check failed:', error)
    const code = String(error.code || '')
    const message = String(error.message || '').toLowerCase()
    const detail =
      code === 'PGRST205' || code === '42P01' || message.includes('could not find the table')
        ? 'The gym_registrations table was not found. Apply the FitCo SQL migration in Supabase.'
        : code === '401' || code === '403' || code.startsWith('PGRST3')
          ? 'Supabase rejected the configured key. Check that SUPABASE_SECRET_KEY is the project secret key.'
          : 'Supabase responded with an error. Check the API server terminal for details.'

    return response.status(503).json({ status: 'error', detail })
  } catch (error) {
    console.error('Supabase readiness check failed:', error)
    const detail =
      error instanceof Error && error.message.includes('SUPABASE_URL')
        ? 'SUPABASE_URL or SUPABASE_SECRET_KEY is missing from FitCo/.env.'
        : error instanceof Error && error.message.toLowerCase().includes('publishable')
          ? 'SUPABASE_SECRET_KEY is set to a publishable key. Replace it with the project secret key.'
        : 'The API could not reach Supabase. Check the project URL, secret key, and API server terminal.'

    return response.status(503).json({ status: 'error', detail })
  }
})

app.use('/api', gymRegistrationsRouter)
app.use('/api', membersRouter)
app.use('/api', teamInvitationsRouter)
app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API endpoint not found.' })
})

app.use(express.static(distDirectory))
app.get(/.*/, (_request, response) => {
  if (!existsSync(indexFile)) {
    return response.status(503).send('Frontend build is missing. Run "npm run build" first.')
  }

  return response.sendFile(indexFile)
})

app.use((error, _request, response, next) => {
  if (response.headersSent) {
    return next(error)
  }

  const status = Number.isInteger(error.status) ? error.status : 500
  if (status >= 500) {
    console.error(error)
  }

  const message =
    status === 413
      ? 'Request body is too large.'
      : status >= 500
        ? 'Unexpected server error.'
        : 'Request body contains invalid JSON.'

  return response.status(status).json({ error: message })
})

app.listen(port, () => {
  console.log(`FitCo Express server listening on http://localhost:${port}`)
})
