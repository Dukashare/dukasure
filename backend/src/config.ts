import 'dotenv/config'
import { z } from 'zod'

const isRender = process.env.RENDER === 'true' || process.env.RENDER_SERVICE_ID !== undefined

const configSchema = z.object({
  DATABASE_URL: z.string().url(),
  FIREBASE_PROJECT_ID: z.string().min(1),
  FIREBASE_SERVICE_ACCOUNT_JSON: isRender
    ? z.string().min(1, 'FIREBASE_SERVICE_ACCOUNT_JSON is required on Render')
    : z.string().optional(),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  WEB_ORIGIN: z.string().url().default('http://127.0.0.1:5173'),
  DELIVERY_FEE_KES: z.coerce.number().int().nonnegative().default(150),
})

export const config = configSchema.parse(process.env)
