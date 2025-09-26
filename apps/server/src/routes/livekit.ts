import type { Request, Response } from 'express'
import { AccessToken } from 'livekit-server-sdk'

export async function getLivekitToken(req: Request, res: Response) {
  const { identity, room } = req.query as { identity?: string; room?: string }
  if (!identity || !room) {
    return res.status(400).json({ error: 'identity and room are required' })
  }

  const apiKey = process.env.LIVEKIT_API_KEY
  const apiSecret = process.env.LIVEKIT_API_SECRET
  const lkUrl = process.env.LIVEKIT_URL
  if (!apiKey || !apiSecret || !lkUrl) {
    return res.status(500).json({ error: 'LiveKit env not configured' })
  }

  const at = new AccessToken(apiKey, apiSecret, {
    identity,
  })
  at.addGrant({ room, roomJoin: true, canPublish: true, canSubscribe: true })
  const token = await at.toJwt()
  res.json({ token, url: lkUrl })
}

