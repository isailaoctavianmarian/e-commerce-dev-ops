import { z } from 'zod'

export const cartItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(99),
  size: z.string().min(1).max(30).optional(),
})

