import type { Request, Response } from 'express'

export function listSessions(_req: Request, res: Response) {
  res.json({ sessions: [] })
}

export function getSession(req: Request, res: Response) {
  res.json({ session: { id: req.params.id } })
}

export function createSession(_req: Request, res: Response) {
  res.status(201).json({ ok: true })
}

export function endSession(req: Request, res: Response) {
  res.json({ ok: true, id: req.params.id })
}


