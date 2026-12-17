import { z } from 'zod'

export const chatSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(2000),
  context: z.object({
    page: z.string().max(120).optional(),
    productId: z.string().uuid().optional(),
  }).optional(),
}).strict()

export const feedbackSchema = z.object({
  messageId: z.string().uuid(),
  rating: z.union([z.literal(-1), z.literal(1)]),
  feedback: z.string().trim().max(1000).optional(),
}).strict()

export const supportSchema = z.object({
  conversationId: z.string().uuid().optional(),
  category: z.enum(['marketplace', 'order', 'payment', 'delivery', 'refund', 'dispute', 'account', 'other']),
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(2000),
  orderId: z.string().uuid().optional(),
}).strict()
