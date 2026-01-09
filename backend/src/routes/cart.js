import express from 'express'

import { db } from '../db/knex.js'
import { cartItemSchema } from '../validation/cart.js'

export const cartRouter = express.Router()

function getCart(req) {
  if (!req.session.cart) req.session.cart = { items: [] }
  if (!Array.isArray(req.session.cart.items)) req.session.cart.items = []
  return req.session.cart
}

cartRouter.get('/', async (req, res) => {
  const cart = getCart(req)
  return res.json(cart)
})

cartRouter.post('/items', async (req, res) => {
  const parsed = cartItemSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payload', details: parsed.error.flatten() })

  const { productId, quantity, size } = parsed.data
  const product = await db('products').where({ id: productId }).first()
  if (!product) return res.status(404).json({ error: 'Product not found' })

  if (product.category === 'NEW') {
    if (!size) return res.status(400).json({ error: 'Size is required for NEW items' })
    const variant = await db('product_variants').where({ product_id: productId, size }).first()
    if (!variant) return res.status(400).json({ error: 'Invalid size' })
    if (variant.stock_qty <= 0) return res.status(400).json({ error: 'Out of stock' })
    if (quantity > variant.stock_qty) return res.status(400).json({ error: 'Insufficient stock' })
  } else {
    // SECOND_HAND: forced one-off quantity, no size
    if (quantity !== 1) return res.status(400).json({ error: 'Quantity must be 1 for SECOND_HAND items' })
    if (!product.is_available) return res.status(400).json({ error: 'Out of stock' })
  }

  const cart = getCart(req)
  const idx = cart.items.findIndex((i) => i.productId === productId && (product.category === 'NEW' ? i.size === size : true))
  if (idx >= 0) {
    cart.items[idx].quantity = product.category === 'SECOND_HAND' ? 1 : quantity
    cart.items[idx].size = product.category === 'NEW' ? size : undefined
  } else {
    cart.items.push({ productId, quantity: product.category === 'SECOND_HAND' ? 1 : quantity, size: product.category === 'NEW' ? size : undefined })
  }

  req.session.cart = cart
  return res.status(201).json(cart)
})

cartRouter.delete('/items/:productId', async (req, res) => {
  const productId = req.params.productId
  const cart = getCart(req)
  cart.items = cart.items.filter((i) => i.productId !== productId)
  req.session.cart = cart
  return res.json(cart)
})

cartRouter.post('/clear', async (req, res) => {
  req.session.cart = { items: [] }
  return res.json(req.session.cart)
})

