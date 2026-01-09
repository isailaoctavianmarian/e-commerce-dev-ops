import express from 'express'
import multer from 'multer'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'

import { db } from '../db/knex.js'
import { adminRequired, authOptional, authRequired } from '../middleware/auth.js'
import { createProductSchema, listProductsQuerySchema, productCategorySchema, updateProductSchema } from '../validation/products.js'

export const productsRouter = express.Router()

const uploadsDir = new URL('../../uploads', import.meta.url).pathname

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => {
      const ext = mimeToExt(file.mimetype) ?? path.extname(file.originalname) ?? ''
      cb(null, `${randomUUID()}${ext}`)
    },
  }),
  limits: {
    files: 5,
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    cb(null, allowed.includes(file.mimetype))
  },
})

function mimeToExt(mime) {
  if (mime === 'image/jpeg') return '.jpg'
  if (mime === 'image/png') return '.png'
  if (mime === 'image/webp') return '.webp'
  return null
}

function toProductDto(product, images, variants) {
  return {
    id: product.id,
    title: product.title,
    category: product.category,
    gender: product.gender,
    type: product.type,
    description: product.description,
    priceCents: product.price_cents,
    createdAt: product.created_at,
    updatedAt: product.updated_at,
    images: images ?? [],
    variants: variants ?? [],
    inStock: product.category === 'SECOND_HAND' ? Boolean(product.is_available) : (variants ?? []).some((v) => v.stockQty > 0),
  }
}

productsRouter.get('/', authOptional, async (req, res) => {
  const isAdmin = req.user?.role === 'ADMIN'
  const parsed = listProductsQuerySchema.safeParse({
    category: req.query.category,
    gender: req.query.gender,
    type: req.query.type,
    size: req.query.size,
  })
  if (!parsed.success) return res.status(400).json({ error: 'Invalid query', details: parsed.error.flatten() })

  const q = db('products').select('*').orderBy('created_at', 'desc')
  if (parsed.data.category) q.where({ category: parsed.data.category })
  if (parsed.data.gender) q.where({ gender: parsed.data.gender })
  if (parsed.data.type) q.where({ type: parsed.data.type })

  if (!isAdmin) {
    // Regular users: hide out-of-stock products (both SECOND_HAND and NEW).
    q.andWhere((qb) => {
      qb.where((qb2) => {
        qb2
          .where({ category: 'SECOND_HAND', is_available: true })
          .orWhere((qb3) => {
            qb3.where({ category: 'NEW' }).whereExists(function () {
              this.select(1)
                .from('product_variants')
                .whereRaw('product_variants.product_id = products.id')
                .andWhere('stock_qty', '>', 0)
            })
          })
      })
    })
  }

  // Size filter: only applies to NEW items, matches variants
  if (parsed.data.size) {
    q.whereExists(function () {
      this.select(1)
        .from('product_variants')
        .whereRaw('product_variants.product_id = products.id')
        .andWhere({ size: parsed.data.size })
        .modify((qb) => {
          if (!isAdmin) qb.andWhere('stock_qty', '>', 0)
        })
    })
  }

  const products = await q
  const ids = products.map((p) => p.id)
  const imagesRows =
    ids.length === 0
      ? []
      : await db('product_images')
          .select('*')
          .whereIn('product_id', ids)
          .orderBy([{ column: 'product_id', order: 'asc' }, { column: 'sort_order', order: 'asc' }])

  const imagesByProduct = new Map()
  for (const img of imagesRows) {
    const arr = imagesByProduct.get(img.product_id) ?? []
    arr.push(img.path)
    imagesByProduct.set(img.product_id, arr)
  }

  const variantsRows =
    ids.length === 0
      ? []
      : await db('product_variants')
          .select(['product_id', 'size', 'stock_qty'])
          .whereIn('product_id', ids)
          .orderBy([{ column: 'product_id', order: 'asc' }, { column: 'size', order: 'asc' }])

  const variantsByProduct = new Map()
  for (const v of variantsRows) {
    const arr = variantsByProduct.get(v.product_id) ?? []
    arr.push({ size: v.size, stockQty: v.stock_qty })
    variantsByProduct.set(v.product_id, arr)
  }

  return res.json({
    products: products.map((p) => toProductDto(p, imagesByProduct.get(p.id) ?? [], variantsByProduct.get(p.id) ?? [])),
  })
})

productsRouter.get('/:id', authOptional, async (req, res) => {
  const isAdmin = req.user?.role === 'ADMIN'
  const id = req.params.id
  const product = await db('products').where({ id }).first()
  if (!product) return res.status(404).json({ error: 'Not found' })
  if (!isAdmin && product.category === 'SECOND_HAND' && !product.is_available) {
    return res.status(404).json({ error: 'Not found' })
  }

  const images = await db('product_images').where({ product_id: id }).orderBy('sort_order', 'asc').select('*')
  const variants = await db('product_variants').where({ product_id: id }).orderBy('size', 'asc').select(['size', 'stock_qty'])

  return res.json({
    product: toProductDto(
      product,
      images.map((i) => i.path),
      variants.map((v) => ({ size: v.size, stockQty: v.stock_qty })),
    ),
  })
})

productsRouter.post('/', authRequired, adminRequired, async (req, res) => {
  const parsed = createProductSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payload', details: parsed.error.flatten() })

  const { title, category, gender, type, description, priceCents, variants } = parsed.data

  const result = await db.transaction(async (trx) => {
    const [product] = await trx('products')
      .insert({
        title,
        category,
        gender,
        type,
        description,
        price_cents: priceCents,
        is_available: true,
      })
      .returning('*')

    if (category === 'NEW') {
      const v = variants ?? []
      if (!v.length) throw new Error('NEW products must include variants')
      await trx('product_variants').insert(
        v.map((x) => ({ product_id: product.id, size: x.size, stock_qty: x.stockQty })),
      )
    }

    return product
  })

  const vrows = await db('product_variants').where({ product_id: result.id }).orderBy('size', 'asc').select(['size', 'stock_qty'])
  return res.status(201).json({
    product: toProductDto(
      result,
      [],
      vrows.map((v) => ({ size: v.size, stockQty: v.stock_qty })),
    ),
  })
})

productsRouter.patch('/:id', authRequired, adminRequired, async (req, res) => {
  const id = req.params.id
  const parsed = updateProductSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payload', details: parsed.error.flatten() })

  const existing = await db('products').where({ id }).first()
  if (!existing) return res.status(404).json({ error: 'Not found' })

  const nextCategory = parsed.data.category ?? existing.category
  const nextGender = parsed.data.gender ?? existing.gender
  const nextType = parsed.data.type ?? existing.type

  const next = {
    title: parsed.data.title ?? existing.title,
    category: nextCategory,
    gender: nextGender,
    type: nextType,
    description: parsed.data.description ?? existing.description,
    price_cents: parsed.data.priceCents ?? existing.price_cents,
    updated_at: db.fn.now(),
    is_available: nextCategory === 'SECOND_HAND' ? true : existing.is_available,
  }

  await db.transaction(async (trx) => {
    await trx('products').where({ id }).update(next)

    if (nextCategory === 'NEW') {
      const v = parsed.data.variants
      if (!v || !v.length) throw new Error('NEW products must include variants')
      await trx('product_variants').where({ product_id: id }).del()
      await trx('product_variants').insert(v.map((x) => ({ product_id: id, size: x.size, stock_qty: x.stockQty })))
    } else {
      // SECOND_HAND: ensure no variants
      await trx('product_variants').where({ product_id: id }).del()
    }
  })

  const product = await db('products').where({ id }).first()
  const images = await db('product_images').where({ product_id: id }).orderBy('sort_order', 'asc').select('*')
  const variants = await db('product_variants').where({ product_id: id }).orderBy('size', 'asc').select(['size', 'stock_qty'])

  return res.json({
    product: toProductDto(
      product,
      images.map((i) => i.path),
      variants.map((v) => ({ size: v.size, stockQty: v.stock_qty })),
    ),
  })
})

productsRouter.post('/:id/images', authRequired, adminRequired, upload.array('images', 5), async (req, res) => {
  const id = req.params.id
  const product = await db('products').where({ id }).first()
  if (!product) return res.status(404).json({ error: 'Not found' })

  if (!req.files || req.files.length === 0) return res.status(400).json({ error: 'No images uploaded' })

  const categoryParse = productCategorySchema.safeParse(product.category)
  if (!categoryParse.success) return res.status(400).json({ error: 'Product category invalid' })

  const maxSortRow = await db('product_images').where({ product_id: id }).max('sort_order as max').first()
  let nextSort = Number(maxSortRow?.max ?? -1) + 1

  const rows = req.files.map((f) => {
    const file = /** @type {import('multer').File} */ (f)
    const imgPath = `/uploads/${file.filename}`
    const row = { product_id: id, path: imgPath, sort_order: nextSort }
    nextSort += 1
    return row
  })

  await db('product_images').insert(rows)

  const images = await db('product_images').where({ product_id: id }).orderBy('sort_order', 'asc').select('*')

  return res.status(201).json({
    product: toProductDto(
      product,
      images.map((i) => i.path),
    ),
  })
})

productsRouter.delete('/:id', authRequired, adminRequired, async (req, res) => {
  const id = req.params.id

  const product = await db('products').where({ id }).first()
  if (!product) return res.status(404).json({ error: 'Not found' })

  const images = await db('product_images').where({ product_id: id }).select(['path'])

  await db.transaction(async (trx) => {
    await trx('product_images').where({ product_id: id }).del()
    await trx('products').where({ id }).del()
  })

  // Best-effort delete files from disk
  await Promise.all(
    images.map(async (img) => {
      const p = img.path
      if (!p || !p.startsWith('/uploads/')) return
      const filename = p.slice('/uploads/'.length)
      const diskPath = path.join(uploadsDir, filename)
      await fs.unlink(diskPath).catch(() => {})
    }),
  )

  return res.status(204).send()
})
