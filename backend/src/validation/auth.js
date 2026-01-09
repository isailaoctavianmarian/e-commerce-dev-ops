import { z } from 'zod'

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
  name: z.string().min(1).max(200).optional(),
})

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
})

