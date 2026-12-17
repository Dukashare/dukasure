import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { adminRouter } from './routes/admin.js'
import { config } from './config.js'
import { disputesRouter } from './routes/disputes.js'
import { healthRouter } from './routes/health.js'
import { moderationRouter } from './routes/moderation.js'
import { notificationsRouter } from './routes/notifications.js'
import { ordersRouter } from './routes/orders.js'
import { paymentsRouter } from './routes/payments.js'
import { productsRouter } from './routes/products.js'
import { usersRouter } from './routes/users.js'
import { vendorsRouter } from './routes/vendors.js'
import { aiRouter } from './modules/ai/ai.routes.js'

export const app = express()

app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use(helmet())
app.use(cors({ origin: config.WEB_ORIGIN }))
app.use(express.json({ limit: '32kb' }))
app.use('/api/v1', rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
}))

app.use('/api/v1', healthRouter)
app.use('/api/v1/products', productsRouter)
app.use('/api/v1/users', usersRouter)
app.use('/api/v1/orders', ordersRouter)
app.use('/api/v1/moderation', moderationRouter)
app.use('/api/v1/disputes', disputesRouter)
app.use('/api/v1/notifications', notificationsRouter)
app.use('/api/v1/payments', paymentsRouter)
app.use('/api/v1/vendors', vendorsRouter)
app.use('/api/v1/admin', adminRouter)
app.use('/api/v1/ai', aiRouter)

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' })
})

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: 'Malformed JSON request body' })
    return
  }
  console.error('API request failed', error)
  res.status(500).json({ error: 'Internal server error' })
})
