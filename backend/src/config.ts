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
  MPESA_CONSUMER_KEY: z.string().optional(),
  MPESA_CONSUMER_SECRET: z.string().optional(),
  MPESA_SHORTCODE: z.string().optional(),
  MPESA_PASSKEY: z.string().optional(),
  MPESA_CALLBACK_URL: z.string().url().optional(),
  MPESA_CALLBACK_TOKEN: z.preprocess(
    (value) => value === '' ? undefined : value,
    z.string().min(32).optional(),
  ),
  MPESA_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
  // Payments remain disabled unless explicitly enabled for a verified environment.
  MPESA_PAYMENTS_ENABLED: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  COHERE_API_KEY: z.string().optional(),
  COHERE_CHAT_MODEL: z.string().default('command-a-03-2025'),
  COHERE_EMBED_MODEL: z.string().default('embed-v5.0-fast'),
  AI_MAX_TOKENS: z.coerce.number().int().min(64).max(4096).default(800),
  AI_TEMPERATURE: z.coerce.number().min(0).max(1).default(0.2),
  AI_RATE_LIMIT: z.coerce.number().int().min(1).max(120).default(20),
})

export const config = configSchema.parse(process.env)
