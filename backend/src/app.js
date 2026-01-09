import express from 'express'
import cors from 'cors'
import session from 'express-session'
import pgSession from 'connect-pg-simple'

import { env } from './config/env.js'
import { pool } from './db/pool.js'
import { authRouter } from './routes/auth.js'
import { productsRouter } from './routes/products.js'
import { cartRouter } from './routes/cart.js'
import { adminOrdersRouter, ordersRouter } from './routes/orders.js'

export function createApp() {
  const app = express()

  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '1mb' }))

  const PgSession = pgSession(session)
  app.use(
    session({
      store: new PgSession({
        pool,
        tableName: 'session',
        createTableIfMissing: true,
      }),
      secret: env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        maxAge: 1000 * 60 * 60 * 24 * 7,
      },
    }),
  )

  app.use('/uploads', express.static(new URL('../uploads', import.meta.url).pathname))

  app.use('/api/auth', authRouter)
  app.use('/api/products', productsRouter)
  app.use('/api/cart', cartRouter)
  app.use('/api/orders', ordersRouter)
  app.use('/api/admin/orders', adminOrdersRouter)

  app.get('/health', (req, res) => {
    res.json({ status: 'OK' })
  })

  return app
}

