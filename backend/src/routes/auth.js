import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

import { db } from '../db/knex.js'
import { env } from '../config/env.js'
import { authRequired } from '../middleware/auth.js'
import { loginSchema, registerSchema } from '../validation/auth.js'

export const authRouter = express.Router()

function toUserDto(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name ?? null,
  }
}

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payload', details: parsed.error.flatten() })

  const { email, password, name } = parsed.data

  const existing = await db('users').where({ email }).first()
  if (existing) return res.status(409).json({ error: 'Email already in use' })

  const password_hash = await bcrypt.hash(password, 10)
  const [user] = await db('users')
    .insert({ email, password_hash, role: 'USER', name: name ?? null })
    .returning(['id', 'email', 'role', 'name'])

  const token = jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.JWT_SECRET, {
    expiresIn: '7d',
  })

  return res.status(201).json({ token, user: toUserDto(user) })
})

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payload', details: parsed.error.flatten() })

  const { email, password } = parsed.data
  const user = await db('users').where({ email }).first()
  if (!user) return res.status(401).json({ error: 'Invalid credentials' })

  const ok = await bcrypt.compare(password, user.password_hash)
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' })

  const token = jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.JWT_SECRET, {
    expiresIn: '7d',
  })

  return res.json({ token, user: toUserDto(user) })
})

authRouter.get('/me', authRequired, async (req, res) => {
  const user = await db('users').where({ id: req.user.sub }).first()
  if (!user) return res.status(404).json({ error: 'User not found' })
  return res.json({ user: toUserDto(user) })
})

