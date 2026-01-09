import { z } from 'zod'

export const productCategorySchema = z.enum(['NEW', 'SECOND_HAND'])
export const productGenderSchema = z.enum(['WOMEN', 'MEN', 'BOYS', 'GIRLS'])
export const productTypeSchema = z.enum([
  'TSHIRT',
  'BLOUSE',
  'JEANS',
  'HOODIE',
  'JACKET',
  'DRESS',
  'SKIRT',
  'SHORTS',
  'SHOES',
  'SNEAKERS',
  'BOOTS',
  'SANDALS',
  'BAG',
  'HAT',
  'ACCESSORY',
])

export const createProductSchema = z.object({
  title: z.string().min(1).max(200),
  category: productCategorySchema,
  gender: productGenderSchema,
  type: productTypeSchema,
  description: z.string().min(1).max(5000),
  priceCents: z.number().int().positive(),
  variants: z
    .array(
      z.object({
        size: z.string().min(1).max(30),
        stockQty: z.number().int().min(0).max(100000),
      }),
    )
    .optional(),
})

export const updateProductSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  category: productCategorySchema.optional(),
  gender: productGenderSchema.optional(),
  type: productTypeSchema.optional(),
  description: z.string().min(1).max(5000).optional(),
  priceCents: z.number().int().positive().optional(),
  // For NEW products, UI should send the full variants list.
  variants: z
    .array(
      z.object({
        size: z.string().min(1).max(30),
        stockQty: z.number().int().min(0).max(100000),
      }),
    )
    .optional(),
})

export const listProductsQuerySchema = z.object({
  category: productCategorySchema.optional(),
  gender: productGenderSchema.optional(),
  type: productTypeSchema.optional(),
  size: z.string().min(1).max(30).optional(),
})

