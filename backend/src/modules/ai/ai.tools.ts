import { z } from 'zod'
import type { Cohere } from 'cohere-ai'
import { pool } from '../../db/pool.js'
import type { ApiUser } from '../../auth/requireUser.js'
import { retrieveKnowledge } from './ai.retrieval.js'

const searchProductsSchema = z.object({
  query: z.string().trim().max(160).optional(),
  category: z.enum(['fashion', 'electronics', 'home', 'beauty', 'kids', 'grocery']).optional(),
  maxPriceKes: z.number().int().positive().optional(),
  limit: z.number().int().min(1).max(20).default(10),
}).strict()

const productIdsSchema = z.object({
  productIds: z.array(z.string().uuid()).min(1).max(5),
}).strict()

const productIdSchema = z.object({
  productId: z.string().uuid(),
}).strict()

const orderIdSchema = z.object({
  orderId: z.string().uuid(),
}).strict()

const policySchema = z.object({
  query: z.string().trim().min(2).max(200),
}).strict()

const supportSchema = z.object({
  category: z.enum(['marketplace', 'order', 'payment', 'delivery', 'refund', 'dispute', 'account', 'other']),
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(2000),
  orderId: z.string().uuid().optional(),
}).strict()

export const AI_TOOL_DEFINITIONS: Cohere.ToolV2[] = [
  { type: 'function', function: { name: 'search_products', description: 'Search approved DUKASURE listings from the live PostgreSQL catalogue.', parameters: { type: 'object', properties: { query: { type: 'string' }, category: { type: 'string', enum: ['fashion', 'electronics', 'home', 'beauty', 'kids', 'grocery'] }, maxPriceKes: { type: 'integer' }, limit: { type: 'integer', minimum: 1, maximum: 20 } }, required: [] } } },
  { type: 'function', function: { name: 'get_product_details', description: 'Retrieve current stock, price, vendor verification, and description for one live listing.', parameters: { type: 'object', properties: { productId: { type: 'string' } }, required: ['productId'] } } },
  { type: 'function', function: { name: 'compare_products', description: 'Compare up to five real DUKASURE listings by price, stock, category, and vendor verification.', parameters: { type: 'object', properties: { productIds: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 5 } }, required: ['productIds'] } } },
  { type: 'function', function: { name: 'get_marketplace_policy', description: 'Retrieve approved DUKASURE policy and marketplace guidance.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } } },
  { type: 'function', function: { name: 'search_marketplace_faq', description: 'Search approved DUKASURE FAQs for buyer, payment, escrow, delivery, or account help.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } } },
  { type: 'function', function: { name: 'get_my_orders', description: 'Retrieve only the authenticated buyer own orders. Requires authentication.', parameters: { type: 'object', properties: {}, required: [] } } },
  { type: 'function', function: { name: 'get_order_status', description: 'Retrieve one authorized buyer own order status.', parameters: { type: 'object', properties: { orderId: { type: 'string' } }, required: ['orderId'] } } },
  { type: 'function', function: { name: 'get_payment_status', description: 'Retrieve the latest real payment status for an authorized buyer own order.', parameters: { type: 'object', properties: { orderId: { type: 'string' } }, required: ['orderId'] } } },
  { type: 'function', function: { name: 'get_delivery_status', description: 'Retrieve authorized delivery and escrow status for an buyer own order.', parameters: { type: 'object', properties: { orderId: { type: 'string' } }, required: ['orderId'] } } },
  { type: 'function', function: { name: 'create_support_ticket', description: 'Create a DUKASURE human-support ticket with a clear validated request.', parameters: { type: 'object', properties: { category: { type: 'string', enum: ['marketplace', 'order', 'payment', 'delivery', 'refund', 'dispute', 'account', 'other'] }, subject: { type: 'string' }, description: { type: 'string' }, orderId: { type: 'string' } }, required: ['category', 'subject', 'description'] } } },
]

function parseToolArgs<T>(name: string, raw: string, schema: z.ZodType<T>): T {
  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(raw || '{}')
  } catch {
    throw new Error(`Invalid arguments for ${name}`)
  }
  const result = schema.safeParse(parsedJson)
  if (!result.success) throw new Error(`Invalid arguments for ${name}`)
  return result.data
}

export async function executeAiTool(name: string, rawArguments: string, user: ApiUser | undefined, conversationId?: string) {
  switch (name) {
    case 'search_products': {
      const args = parseToolArgs(name, rawArguments, searchProductsSchema)
      const result = await pool.query(
        `SELECT p.id, p.category, p.name, p.description, p.price_kes AS "priceKes",
                p.stock, p.image_url AS "imageUrl", v.id AS "vendorId",
                v.display_name AS "vendorName", v.city AS "vendorCity",
                v.status AS "vendorStatus"
         FROM products p JOIN vendors v ON v.id = p.vendor_id
         WHERE p.status = 'approved' AND v.status = 'verified'
           AND ($1::text IS NULL OR p.category = $1)
           AND ($2::integer IS NULL OR p.price_kes <= $2)
           AND ($3::text IS NULL OR (
             to_tsvector('english', coalesce(p.name::text, '') || ' ' || coalesce(p.description::text, ''))
             @@ plainto_tsquery('english', $3)
             OR p.name::text ILIKE '%' || $3 || '%'
           ))
         ORDER BY p.created_at DESC LIMIT $4`,
        [args.category ?? null, args.maxPriceKes ?? null, args.query ?? null, args.limit],
      )
      return { products: result.rows }
    }
    case 'get_product_details': {
      const args = parseToolArgs(name, rawArguments, productIdSchema)
      const result = await pool.query(
        `SELECT p.id, p.category, p.name, p.description, p.price_kes AS "priceKes",
                p.stock, p.image_url AS "imageUrl", v.id AS "vendorId",
                v.display_name AS "vendorName", v.city AS "vendorCity",
                v.status AS "vendorStatus", v.bio AS "vendorBio"
         FROM products p JOIN vendors v ON v.id = p.vendor_id
         WHERE p.id = $1 AND p.status = 'approved' AND v.status = 'verified'`,
        [args.productId],
      )
      if (!result.rowCount) return { product: null, message: 'No approved verified product was found for that identifier.' }
      return { product: result.rows[0], variants: [], minimumOrderQuantity: 1 }
    }
    case 'compare_products': {
      const args = parseToolArgs(name, rawArguments, productIdsSchema)
      const result = await pool.query(
        `SELECT p.id, p.category, p.name, p.description, p.price_kes AS "priceKes",
                p.stock, p.image_url AS "imageUrl", v.display_name AS "vendorName",
                v.status AS "vendorStatus"
         FROM products p JOIN vendors v ON v.id = p.vendor_id
         WHERE p.id = ANY($1::uuid[]) AND p.status = 'approved' AND v.status = 'verified'
         ORDER BY p.price_kes`,
        [args.productIds],
      )
      return { products: result.rows }
    }
    case 'get_marketplace_policy':
    case 'search_marketplace_faq': {
      const args = parseToolArgs(name, rawArguments, policySchema)
      const rows = await retrieveKnowledge(args.query, user?.role === 'vendor' ? 'vendor' : user?.role === 'operations' ? 'operations' : 'buyer')
      return { references: rows.map(({ slug, title, source }) => ({ slug, title, source })), passages: rows }
    }
    case 'get_my_orders': {
      if (!user || user.role !== 'buyer') return { authorized: false, message: 'Sign in with a buyer account to view your own orders.' }
      const result = await pool.query(
        `SELECT id, amount_kes AS "amountKes", delivery_kes AS "deliveryKes",
                order_status AS "orderStatus", payment_status AS "paymentStatus",
                escrow_status AS "escrowStatus", created_at AS "createdAt"
         FROM orders WHERE buyer_id = $1 ORDER BY created_at DESC LIMIT 20`,
        [user.id],
      )
      return { authorized: true, orders: result.rows }
    }
    case 'get_order_status':
    case 'get_delivery_status':
    case 'get_payment_status': {
      if (!user || user.role !== 'buyer') return { authorized: false, message: 'Sign in with a buyer account to access private order information.' }
      const args = parseToolArgs(name, rawArguments, orderIdSchema)
      const order = await pool.query(
        `SELECT id, amount_kes AS "amountKes", delivery_kes AS "deliveryKes",
                order_status AS "orderStatus", payment_status AS "paymentStatus",
                escrow_status AS "escrowStatus", created_at AS "createdAt"
         FROM orders WHERE id = $1 AND buyer_id = $2`,
        [args.orderId, user.id],
      )
      if (!order.rowCount) return { authorized: false, message: 'That order was not found in your account.' }
      if (name === 'get_payment_status') {
        const payment = await pool.query(
          `SELECT id, status, amount_kes AS "amountKes", provider_reference AS "providerReference",
                  failure_reason AS "failureReason", created_at AS "createdAt"
           FROM payments WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1`,
          [args.orderId],
        )
        return { authorized: true, order: order.rows[0], payment: payment.rows[0] ?? null }
      }
      return { authorized: true, order: order.rows[0] }
    }
    case 'create_support_ticket': {
      if (!user) return { authorized: false, message: 'Sign in or provide a support request through the public escalation form.' }
      const args = parseToolArgs(name, rawArguments, supportSchema)
      if (args.orderId) {
        const owned = await pool.query('SELECT 1 FROM orders WHERE id = $1 AND buyer_id = $2', [args.orderId, user.id])
        if (!owned.rowCount) throw new Error('The supplied order is not associated with your account')
      }
      const result = await pool.query(
        `INSERT INTO ai_support_tickets (user_id, conversation_id, category, subject, description, order_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, status, created_at AS "createdAt"`,
        [user.id, conversationId ?? null, args.category, args.subject, args.description, args.orderId ?? null],
      )
      return { ticket: result.rows[0] }
    }
    default:
      throw new Error(`Tool ${name} is not allowlisted`)
  }
}
