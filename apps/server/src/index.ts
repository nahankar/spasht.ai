import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { getLivekitToken } from './routes/livekit'
import { listUsers, getUser, createUser, updateUser, deleteUser } from './routes/users'
import { listPersonas, getPersona } from './routes/personas'
import { listSessions, getSession, createSession, endSession } from './routes/sessions'
import { getSettings, updateSettings } from './routes/settings'
import { assistantText } from './routes/assistant'

const app = express()
app.use(cors())
app.use(express.json())

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.get('/livekit/token', getLivekitToken)

// users
app.get('/users', listUsers)
app.get('/users/:id', getUser)
app.post('/users', createUser)
app.put('/users/:id', updateUser)
app.delete('/users/:id', deleteUser)

// personas
app.get('/personas', listPersonas)
app.get('/personas/:id', getPersona)

// sessions
app.get('/sessions', listSessions)
app.get('/sessions/:id', getSession)
app.post('/sessions', createSession)
app.post('/sessions/:id/end', endSession)

// settings
app.get('/settings', getSettings)
app.put('/settings', updateSettings)

// assistant
app.post('/assistant/text', assistantText)

const port = process.env.PORT ? Number(process.env.PORT) : 4000
app.listen(port, () => {
  console.log(`server listening on http://localhost:${port}`)
})

