import express from 'express'

import { db } from '../db/knex.js'
import { authOptional, authRequired, adminRequired } from '../middleware/auth.js'
import { createOrderSchema } from '../validation/orders.js'

export const ordersRouter = express.Router()
export const adminOrdersRouter = express.Router()

function getCart(req) {
  if (!req.session.cart) req.session.cart = { items: [] }
  if (!Array.isArray(req.session.cart.items)) req.session.cart.items = []
  return req.session.cart
}

ordersRouter.post('/', authOptional, async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payload', details: parsed.error.flatten() })

  const cart = getCart(req)
  if (!cart.items.length) return res.status(400).json({ error: 'Cart is empty' })

  const { fullName, addressLine1, city, phone, notes } = parsed.data

  try {
    const order = await db.transaction(async (trx) => {
      const productIds = cart.items.map((i) => i.productId)
      const products = await trx('products')
        .select(['id', 'title', 'category', 'price_cents', 'is_available'])
        .whereIn('id', productIds)
      const byId = new Map(products.map((p) => [p.id, p]))

      for (const item of cart.items) {
        if (!byId.has(item.productId)) throw new Error(`Product not found: ${item.productId}`)
      }

      // Validate stock rules + compute order items with sizes
      const orderItems = []
      for (const item of cart.items) {
        const p = byId.get(item.productId)

        if (p.category === 'SECOND_HAND') {
          if (!p.is_available) throw new Error('Out of stock')
          orderItems.push({
            product_id: p.id,
            quantity: 1,
            unit_price_cents: p.price_cents,
            size: null,
          })
          continue
        }

        // NEW items require size + stock
        const size = item.size
        if (!size) throw new Error('Missing size for a NEW item in cart. Please select a size.')
        const v = await trx('product_variants').where({ product_id: p.id, size }).first()
        if (!v) throw new Error('Invalid size')
        if (v.stock_qty <= 0) throw new Error('Out of stock')
        if (item.quantity > v.stock_qty) throw new Error('Insufficient stock for selected size')

        orderItems.push({
          product_id: p.id,
          quantity: item.quantity,
          unit_price_cents: p.price_cents,
          size,
        })
      }

      const [createdOrder] = await trx('orders')
        .insert({
          user_id: req.user?.sub ?? null,
          full_name: fullName,
          address_line1: addressLine1,
          city,
          phone,
          notes: notes ?? null,
          status: 'PENDING',
        })
        .returning('*')

      await trx('order_items').insert(
        orderItems.map((x) => ({
          order_id: createdOrder.id,
          product_id: x.product_id,
          quantity: x.quantity,
          unit_price_cents: x.unit_price_cents,
          size: x.size,
        })),
      )

      // Decrement stock
      for (const item of cart.items) {
        const p = byId.get(item.productId)
        if (p.category === 'SECOND_HAND') {
          await trx('products').where({ id: p.id }).update({ is_available: false })
        } else {
          await trx('product_variants')
            .where({ product_id: p.id, size: item.size })
            .andWhere('stock_qty', '>=', item.quantity)
            .decrement('stock_qty', item.quantity)
        }
      }

      return { createdOrder, products, orderItems }
    })

    req.session.cart = { items: [] }

    return res.status(201).json({ orderId: order.createdOrder.id })
  } catch (e) {
    const msg = e instanceof Error && e.message ? e.message : 'Unable to create order'
    return res.status(400).json({ error: msg })
  }
})

ordersRouter.get('/my', authRequired, async (req, res) => {
  const orders = await db('orders').where({ user_id: req.user.sub }).orderBy('created_at', 'desc').select('*')
  return res.json({ orders })
})

adminOrdersRouter.get('/', authRequired, adminRequired, async (req, res) => {
  const orders = await db('orders').orderBy('created_at', 'desc').select('*')
  const orderIds = orders.map((o) => o.id)

  const items =
    orderIds.length === 0
      ? []
      : await db('order_items')
          .join('products', 'order_items.product_id', 'products.id')
          .whereIn('order_items.order_id', orderIds)
          .select([
            'order_items.order_id as order_id',
            'order_items.product_id as product_id',
            'order_items.quantity as quantity',
            'order_items.size as size',
            'order_items.unit_price_cents as unit_price_cents',
            'products.title as title',
          ])
          .orderBy([{ column: 'order_items.order_id', order: 'asc' }])

  const itemsByOrder = new Map()
  for (const it of items) {
    const arr = itemsByOrder.get(it.order_id) ?? []
    arr.push({
      productId: it.product_id,
      title: it.title,
      size: it.size ?? null,
      quantity: it.quantity,
      unitPriceCents: it.unit_price_cents,
      subtotalCents: it.unit_price_cents * it.quantity,
    })
    itemsByOrder.set(it.order_id, arr)
  }

  return res.json({
    orders: orders.map((o) => {
      const lineItems = itemsByOrder.get(o.id) ?? []
      const totalCents = lineItems.reduce((s, x) => s + x.subtotalCents, 0)
      return { ...o, items: lineItems, totalCents }
    }),
  })
})

adminOrdersRouter.patch('/:id/status', authRequired, adminRequired, async (req, res) => {
  const id = req.params.id
  const nextStatus = req.body?.status

  if (!['PAID', 'COMPLETED'].includes(nextStatus)) return res.status(400).json({ error: 'Invalid status' })

  const order = await db('orders').where({ id }).first()
  if (!order) return res.status(404).json({ error: 'Not found' })

  if (nextStatus === 'PAID') {
    if (order.status !== 'PENDING') return res.status(400).json({ error: 'Order is not PENDING' })
    const [updated] = await db('orders').where({ id }).update({ status: 'PAID' }).returning('*')
    return res.json({ order: updated })
  }

  // COMPLETED
  if (order.status !== 'PAID') return res.status(400).json({ error: 'Order must be PAID to complete' })
  const [updated] = await db('orders')
    .where({ id })
    .update({ status: 'COMPLETED', completed_at: db.fn.now() })
    .returning('*')
  return res.json({ order: updated })
})
