import { z } from 'zod'

export const createOrderSchema = z.object({
  fullName: z.string().min(1).max(200),
  addressLine1: z.string().min(1).max(300),
  city: z.string().min(1).max(100),
  phone: z.string().min(5).max(30),
  notes: z.string().max(2000).optional(),
})

