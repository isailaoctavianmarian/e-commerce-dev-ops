import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export function authRequired(req, res, next) {
  const header = req.headers.authorization
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null

  if (!token) return res.status(401).json({ error: 'Unauthorized' })

  try {
    const payload = jwt.verify(token, env.JWT_SECRET)
    req.user = payload
    return next()
  } catch {
    return res.status(401).json({ error: 'Unauthorized' })
  }
}

export function authOptional(req, res, next) {
  const header = req.headers.authorization
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null
  if (!token) return next()

  try {
    const payload = jwt.verify(token, env.JWT_SECRET)
    req.user = payload
  } catch {
    // ignore bad token for optional auth
  }

  return next()
}

export function adminRequired(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized' })
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' })
  return next()
}

