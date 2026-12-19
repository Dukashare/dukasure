import { z } from 'zod'
import type { Cohere } from 'cohere-ai'
import { pool } from '../../db/pool.js'
import type { ApiUser } from '../../auth/requireUser.js'
import { retrieveKnowledge } from './ai.retrieval.js'

const searchProductsSchema = z.object({
  query: z.string().trim().max(160),
  category: z.enum(['fashion', 'electronics', 'home', 'beauty', 'kids', 'grocery']).optional(),
  minPriceKes: z.number().int().nonnegative().optional(),
  maxPriceKes: z.number().int().positive().optional(),
  inStock: z.boolean().optional(),
  limit: z.number().int().min(1).max(20).default(10),
}).strict().refine((args) => args.minPriceKes === undefined || args.maxPriceKes === undefined || args.minPriceKes <= args.maxPriceKes, {
  message: 'Minimum price must not exceed maximum price',
})

const myOrdersSchema = z.object({ scope: z.literal('own') }).strict()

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

const supportTicketSchema = z.object({
  category: z.enum(['marketplace', 'order', 'payment', 'delivery', 'refund', 'dispute', 'account', 'other']),
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(2000),
  orderId: z.string().uuid().optional(),
}).strict()

const vendorOwnScopeSchema = z.object({ scope: z.literal('own') }).strict()
const searchVendorsSchema = z.object({ query: z.string().trim().min(2).max(120) }).strict()
const vendorIdSchema = z.object({ vendorId: z.string().uuid() }).strict()

export const PUBLIC_AI_TOOL_DEFINITIONS: Cohere.ToolV2[] = [
  { type: 'function', function: { name: 'search_products', description: 'Search approved DUKASURE catalogue listings by query, category, price, or stock. Include an empty query when filtering only by category, price, or availability.', parameters: { type: 'object', properties: { query: { type: 'string' }, category: { type: 'string', enum: ['fashion', 'electronics', 'home', 'beauty', 'kids', 'grocery'] }, minPriceKes: { type: 'integer' }, maxPriceKes: { type: 'integer' }, inStock: { type: 'boolean' }, limit: { type: 'integer' } }, required: ['query'] } } },
  { type: 'function', function: { name: 'get_product_details', description: 'Retrieve current approved listing specifications, price, stock, quality grades, and verified vendor details.', parameters: { type: 'object', properties: { productId: { type: 'string' } }, required: ['productId'] } } },
  { type: 'function', function: { name: 'compare_products', description: 'Compare up to five approved DUKASURE listings by price, stock, category, and quality grades.', parameters: { type: 'object', properties: { productIds: { type: 'array', items: { type: 'string' } } }, required: ['productIds'] } } },
  { type: 'function', function: { name: 'search_vendors', description: 'Search public profiles of verified DUKASURE vendors by name or city.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } } },
  { type: 'function', function: { name: 'get_public_vendor_profile', description: 'Retrieve a verified public DUKASURE vendor profile and approved listing count.', parameters: { type: 'object', properties: { vendorId: { type: 'string' } }, required: ['vendorId'] } } },
  { type: 'function', function: { name: 'get_marketplace_policy', description: 'Retrieve approved public or role-appropriate DUKASURE policy guidance.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } } },
  { type: 'function', function: { name: 'search_marketplace_faq', description: 'Search approved DUKASURE FAQs for marketplace, payment, escrow, delivery, or account help.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } } },
]

export const BUYER_AI_TOOL_DEFINITIONS: Cohere.ToolV2[] = [
  { type: 'function', function: { name: 'get_my_orders', description: 'Retrieve only the authenticated buyer own orders. Set scope to own.', parameters: { type: 'object', properties: { scope: { type: 'string', enum: ['own'] } }, required: ['scope'] } } },
  { type: 'function', function: { name: 'get_order_status', description: 'Retrieve one order status only when it belongs to the authenticated buyer.', parameters: { type: 'object', properties: { orderId: { type: 'string' } }, required: ['orderId'] } } },
  { type: 'function', function: { name: 'get_payment_status', description: 'Retrieve payment and escrow status only for the authenticated buyer own order.', parameters: { type: 'object', properties: { orderId: { type: 'string' } }, required: ['orderId'] } } },
  { type: 'function', function: { name: 'get_delivery_status', description: 'Retrieve delivery and escrow status only for the authenticated buyer own order.', parameters: { type: 'object', properties: { orderId: { type: 'string' } }, required: ['orderId'] } } },
  { type: 'function', function: { name: 'create_support_ticket', description: 'Create a DUKASURE support ticket only when the authenticated user explicitly requests human support.', parameters: { type: 'object', properties: { category: { type: 'string', enum: ['marketplace', 'order', 'payment', 'delivery', 'refund', 'dispute', 'account', 'other'] }, subject: { type: 'string' }, description: { type: 'string' }, orderId: { type: 'string' } }, required: ['category', 'subject', 'description'] } } },
]

export const VENDOR_AI_TOOL_DEFINITIONS: Cohere.ToolV2[] = [
  { type: 'function', function: { name: 'get_vendor_profile', description: 'Retrieve the authenticated vendor own public profile and verification status.', parameters: { type: 'object', properties: { scope: { type: 'string', enum: ['own'] } }, required: ['scope'] } } },
  { type: 'function', function: { name: 'get_vendor_listings', description: 'Retrieve the authenticated vendor own listings, inventory, and quality-grade statuses.', parameters: { type: 'object', properties: { scope: { type: 'string', enum: ['own'] } }, required: ['scope'] } } },
  { type: 'function', function: { name: 'get_vendor_orders', description: 'Retrieve orders containing the authenticated vendor own products without buyer personal details.', parameters: { type: 'object', properties: { scope: { type: 'string', enum: ['own'] } }, required: ['scope'] } } },
  { type: 'function', function: { name: 'get_vendor_earnings', description: 'Retrieve held, frozen, released, and refunded totals for the authenticated vendor only.', parameters: { type: 'object', properties: { scope: { type: 'string', enum: ['own'] } }, required: ['scope'] } } },
  { type: 'function', function: { name: 'create_support_ticket', description: 'Create a DUKASURE support ticket only when the authenticated vendor explicitly requests human support.', parameters: { type: 'object', properties: { category: { type: 'string', enum: ['marketplace', 'order', 'payment', 'delivery', 'refund', 'dispute', 'account', 'other'] }, subject: { type: 'string' }, description: { type: 'string' }, orderId: { type: 'string' } }, required: ['category', 'subject', 'description'] } } },
]

const publicToolNames = new Set(PUBLIC_AI_TOOL_DEFINITIONS.map((tool) => tool.function?.name).filter((name): name is string => Boolean(name)))
const buyerToolNames = new Set(BUYER_AI_TOOL_DEFINITIONS.map((tool) => tool.function?.name).filter((name): name is string => Boolean(name)))
const vendorToolNames = new Set(VENDOR_AI_TOOL_DEFINITIONS.map((tool) => tool.function?.name).filter((name): name is string => Boolean(name)))
const knownToolNames = new Set([...publicToolNames, ...buyerToolNames, ...vendorToolNames])

export function getAiToolsForUser(user: ApiUser | undefined, allowSupportTicket = false): Cohere.ToolV2[] {
  const roleTools = !user
    ? PUBLIC_AI_TOOL_DEFINITIONS
    : user.role === 'buyer'
      ? [...PUBLIC_AI_TOOL_DEFINITIONS, ...BUYER_AI_TOOL_DEFINITIONS]
      : user.role === 'vendor'
        ? [...PUBLIC_AI_TOOL_DEFINITIONS, ...VENDOR_AI_TOOL_DEFINITIONS]
        : []
  return allowSupportTicket
    ? roleTools
    : roleTools.filter((tool) => tool.function?.name !== 'create_support_ticket')
}

export function canUseAiTool(name: string, user: ApiUser | undefined, allowSupportTicket = false) {
  if (user?.role === 'operations') return false
  if (name === 'create_support_ticket' && !allowSupportTicket) return false
  if (publicToolNames.has(name)) return true
  if (user?.role === 'buyer' && buyerToolNames.has(name)) return true
  if (user?.role === 'vendor' && vendorToolNames.has(name)) return true
  return false
}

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

const publicQualityGradesSelection = `COALESCE((
  SELECT json_agg(json_build_object(
    'code', g.grade_code,
    'name', g.grade_name,
    'description', g.description,
    'priceKes', g.price_kes,
    'stock', g.stock,
    'minimumOrderQuantity', g.minimum_order_quantity,
    'conditionDetails', g.condition_details,
    'includedItems', g.included_items,
    'warrantyDetails', g.warranty_details,
    'returnConditions', g.return_conditions
  ) ORDER BY g.price_kes)
  FROM product_grades g
  WHERE g.product_id = p.id AND g.status = 'approved'
), '[]'::json)`
const publicProductPriceSelection = `CASE WHEN p.grading_enabled THEN (
  SELECT MIN(g.price_kes) FROM product_grades g
  WHERE g.product_id = p.id AND g.status = 'approved'
) ELSE p.price_kes END`
const publicProductStockSelection = `CASE WHEN p.grading_enabled THEN COALESCE((
  SELECT SUM(g.stock) FROM product_grades g
  WHERE g.product_id = p.id AND g.status = 'approved'
), 0) ELSE p.stock END`

export async function executeAiTool(
  name: string,
  rawArguments: string,
  user: ApiUser | undefined,
  conversationId?: string,
  allowSupportTicket = false,
  guestSessionId?: string,
) {
  const role = user?.role ?? 'guest'
  if (!canUseAiTool(name, user, allowSupportTicket)) {
    console.warn(JSON.stringify({ event: 'ai_tool_execution', toolName: knownToolNames.has(name) ? name : 'unknown', role, outcome: 'denied' }))
    throw new Error('AI tool is not authorized for this role')
  }

  let outcome = 'success'
  try {
    return await executeAuthorizedAiTool(name, rawArguments, user, conversationId, guestSessionId)
  } catch (error) {
    outcome = 'failed'
    throw error
  } finally {
    console.info(JSON.stringify({ event: 'ai_tool_execution', toolName: knownToolNames.has(name) ? name : 'unknown', role, outcome }))
  }
}

async function executeAuthorizedAiTool(
  name: string,
  rawArguments: string,
  user: ApiUser | undefined,
  conversationId?: string,
  guestSessionId?: string,
) {
  switch (name) {
    case 'search_products': {
      const args = parseToolArgs(name, rawArguments, searchProductsSchema)
      const result = await pool.query(
        `SELECT p.id, p.category, p.name, p.description,
                ${publicProductPriceSelection} AS "priceKes",
                ${publicProductStockSelection} AS stock,
                p.image_url AS "imageUrl", v.id AS "vendorId",
                v.display_name AS "vendorName", v.city AS "vendorCity",
                v.status AS "vendorStatus", p.grading_enabled AS "gradingEnabled",
                ${publicQualityGradesSelection} AS "qualityGrades"
         FROM products p JOIN vendors v ON v.id = p.vendor_id
         WHERE p.status = 'approved' AND v.status = 'verified'
           AND ($1::text IS NULL OR p.category = $1)
           AND (
             (p.grading_enabled AND
               (($2::integer IS NULL AND $3::integer IS NULL) OR EXISTS (
                 SELECT 1 FROM product_grades g
                 WHERE g.product_id = p.id AND g.status = 'approved'
                   AND ($2::integer IS NULL OR g.price_kes >= $2)
                   AND ($3::integer IS NULL OR g.price_kes <= $3)
               ))
             )
             OR (NOT p.grading_enabled
               AND ($2::integer IS NULL OR p.price_kes >= $2)
               AND ($3::integer IS NULL OR p.price_kes <= $3)
             )
           )
           AND ($4::boolean IS NULL OR
             ($4 AND (
               (p.grading_enabled AND EXISTS (
                 SELECT 1 FROM product_grades g
                 WHERE g.product_id = p.id AND g.status = 'approved' AND g.stock > 0
               ))
               OR (NOT p.grading_enabled AND p.stock > 0)
             ))
             OR (NOT $4 AND (
               (p.grading_enabled AND NOT EXISTS (
                 SELECT 1 FROM product_grades g
                 WHERE g.product_id = p.id AND g.status = 'approved' AND g.stock > 0
               ))
               OR (NOT p.grading_enabled AND p.stock = 0)
             )))
           AND ($5::text IS NULL OR (
             to_tsvector('english', coalesce(p.name::text, '') || ' ' || coalesce(p.description::text, ''))
             @@ plainto_tsquery('english', $5)
             OR p.name::text ILIKE '%' || $5 || '%'
           ))
         ORDER BY CASE WHEN $5::text IS NOT NULL AND $5 <> ''
                      THEN ts_rank(to_tsvector('english', coalesce(p.name::text, '') || ' ' || coalesce(p.description::text, '')), plainto_tsquery('english', $5))
                      ELSE 0 END DESC,
                  p.created_at DESC
         LIMIT $6`,
        [args.category ?? null, args.minPriceKes ?? null, args.maxPriceKes ?? null, args.inStock ?? null, args.query || null, args.limit],
      )
      return { products: result.rows }
    }
    case 'get_product_details': {
      const args = parseToolArgs(name, rawArguments, productIdSchema)
      const result = await pool.query(
        `SELECT p.id, p.category, p.name, p.description,
                ${publicProductPriceSelection} AS "priceKes",
                ${publicProductStockSelection} AS stock,
                p.image_url AS "imageUrl", v.id AS "vendorId",
                v.display_name AS "vendorName", v.city AS "vendorCity",
                v.status AS "vendorStatus", v.bio AS "vendorBio",
                p.grading_enabled AS "gradingEnabled",
                ${publicQualityGradesSelection} AS "qualityGrades"
         FROM products p JOIN vendors v ON v.id = p.vendor_id
         WHERE p.id = $1 AND p.status = 'approved' AND v.status = 'verified'`,
        [args.productId],
      )
      if (!result.rowCount) return { product: null, message: 'No approved verified product was found for that identifier.' }
      return { product: result.rows[0] }
    }
    case 'compare_products': {
      const args = parseToolArgs(name, rawArguments, productIdsSchema)
      const result = await pool.query(
        `SELECT p.id, p.category, p.name, p.description,
                ${publicProductPriceSelection} AS "priceKes",
                ${publicProductStockSelection} AS stock,
                p.image_url AS "imageUrl", v.display_name AS "vendorName",
                v.status AS "vendorStatus", p.grading_enabled AS "gradingEnabled",
                ${publicQualityGradesSelection} AS "qualityGrades"
         FROM products p JOIN vendors v ON v.id = p.vendor_id
         WHERE p.id = ANY($1::uuid[]) AND p.status = 'approved' AND v.status = 'verified'
         ORDER BY ${publicProductPriceSelection}`,
        [args.productIds],
      )
      return { products: result.rows }
    }
    case 'search_vendors': {
      const args = parseToolArgs(name, rawArguments, searchVendorsSchema)
      const result = await pool.query(
        `SELECT v.id, v.display_name AS "displayName", v.city,
                v.bio, v.status,
                (SELECT COUNT(*)::int FROM products p
                 WHERE p.vendor_id = v.id AND p.status = 'approved') AS "approvedListingCount"
         FROM vendors v
         WHERE v.status = 'verified'
           AND (v.display_name ILIKE '%' || $1 || '%' OR v.city ILIKE '%' || $1 || '%')
         ORDER BY v.display_name
         LIMIT 10`,
        [args.query],
      )
      return { vendors: result.rows }
    }
    case 'get_public_vendor_profile': {
      const args = parseToolArgs(name, rawArguments, vendorIdSchema)
      const result = await pool.query(
        `SELECT v.id, v.display_name AS "displayName", v.city, v.bio, v.status,
                (SELECT COUNT(*)::int FROM products p
                 WHERE p.vendor_id = v.id AND p.status = 'approved') AS "approvedListingCount"
         FROM vendors v
         WHERE v.id = $1 AND v.status = 'verified'`,
        [args.vendorId],
      )
      return { vendor: result.rows[0] ?? null }
    }
    case 'get_marketplace_policy':
    case 'search_marketplace_faq': {
      const args = parseToolArgs(name, rawArguments, policySchema)
      const audience = user?.role === 'vendor' ? 'vendor' : user?.role === 'buyer' ? 'buyer' : 'public'
      const rows = await retrieveKnowledge(args.query, audience)
      return { references: rows.map(({ slug, title, source }) => ({ slug, title, source })), passages: rows }
    }
    case 'get_my_orders': {
      parseToolArgs(name, rawArguments, myOrdersSchema)
      if (!user || user.role !== 'buyer') return { authorized: false, message: 'Sign in with a buyer account to view your own orders.' }
      const result = await pool.query(
        `SELECT id, amount_kes AS "amountKes", delivery_kes AS "deliveryKes",
                order_status AS "orderStatus", payment_status AS "paymentStatus",
                escrow_status AS "escrowStatus",
                delivery_confirmed_at AS "deliveryConfirmedAt",
                created_at AS "createdAt"
         FROM orders WHERE buyer_id = $1 ORDER BY created_at DESC LIMIT 20`,
        [user.id],
      )
      return { authorized: true, orders: result.rows }
    }
    case 'get_order_status':
    case 'get_delivery_status':
    case 'get_payment_status': {
      if (!user || user.role !== 'buyer') throw new Error('Buyer authorization required')
      const args = parseToolArgs(name, rawArguments, orderIdSchema)
      const order = await pool.query(
        `SELECT id, amount_kes AS "amountKes", delivery_kes AS "deliveryKes",
                order_status AS "orderStatus", payment_status AS "paymentStatus",
                escrow_status AS "escrowStatus",
                delivery_confirmed_at AS "deliveryConfirmedAt",
                created_at AS "createdAt"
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
    case 'get_vendor_profile': {
      parseToolArgs(name, rawArguments, vendorOwnScopeSchema)
      if (!user || user.role !== 'vendor') throw new Error('Vendor authorization required')
      const result = await pool.query(
        `SELECT id, display_name AS "displayName", city, bio, status,
                created_at AS "createdAt"
         FROM vendors WHERE owner_user_id = $1`,
        [user.id],
      )
      return { vendor: result.rows[0] ?? null }
    }
    case 'get_vendor_listings': {
      parseToolArgs(name, rawArguments, vendorOwnScopeSchema)
      if (!user || user.role !== 'vendor') throw new Error('Vendor authorization required')
      const result = await pool.query(
        `SELECT p.id, p.category, p.name, p.description, p.price_kes AS "priceKes",
                p.stock, p.status, p.grading_enabled AS "gradingEnabled",
                COALESCE((
                  SELECT json_agg(json_build_object(
                    'code', g.grade_code, 'name', g.grade_name,
                    'priceKes', g.price_kes, 'stock', g.stock,
                    'minimumOrderQuantity', g.minimum_order_quantity,
                    'status', g.status
                  ) ORDER BY g.created_at)
                  FROM product_grades g WHERE g.product_id = p.id
                ), '[]'::json) AS "qualityGrades"
         FROM products p JOIN vendors v ON v.id = p.vendor_id
         WHERE v.owner_user_id = $1
         ORDER BY p.created_at DESC
         LIMIT 50`,
        [user.id],
      )
      return { listings: result.rows }
    }
    case 'get_vendor_orders': {
      parseToolArgs(name, rawArguments, vendorOwnScopeSchema)
      if (!user || user.role !== 'vendor') throw new Error('Vendor authorization required')
      const result = await pool.query(
        `SELECT o.id, o.amount_kes AS "amountKes", o.delivery_kes AS "deliveryKes",
                o.order_status AS "orderStatus", o.payment_status AS "paymentStatus",
                o.escrow_status AS "escrowStatus",
                o.delivery_confirmed_at AS "deliveryConfirmedAt",
                o.created_at AS "createdAt"
         FROM orders o JOIN vendors v ON v.id = o.vendor_id
         WHERE v.owner_user_id = $1
         ORDER BY o.created_at DESC
         LIMIT 50`,
        [user.id],
      )
      return { vendorOrders: result.rows }
    }
    case 'get_vendor_earnings': {
      parseToolArgs(name, rawArguments, vendorOwnScopeSchema)
      if (!user || user.role !== 'vendor') throw new Error('Vendor authorization required')
      const result = await pool.query(
        `SELECT
           COALESCE(SUM(eh.amount_kes) FILTER (WHERE eh.status = 'held'), 0)::int AS "heldKes",
          COALESCE(SUM(eh.amount_kes) FILTER (WHERE eh.status = 'frozen'), 0)::int AS "frozenKes",
           COALESCE(SUM(eh.amount_kes) FILTER (WHERE eh.status = 'released'), 0)::int AS "releasedKes",
           COALESCE(SUM(eh.amount_kes) FILTER (WHERE eh.status = 'refunded'), 0)::int AS "refundedKes"
         FROM escrow_holds eh
         JOIN orders o ON o.id = eh.order_id
         JOIN vendors v ON v.id = o.vendor_id
         WHERE v.owner_user_id = $1`,
        [user.id],
      )
      return { earnings: result.rows[0] }
    }
    case 'create_support_ticket': {
      const args = parseToolArgs(name, rawArguments, supportTicketSchema)
      if (!user || !['buyer', 'vendor'].includes(user.role)) {
        throw new Error('Authenticated buyer or vendor required')
      }
      if (!conversationId) throw new Error('Conversation required to create a support ticket')
      const conversation = await pool.query(
        `SELECT id FROM ai_conversations
         WHERE id = $1
           AND (user_id = $2 OR ($3::text IS NOT NULL AND guest_session_id = $3))
           AND status <> 'deleted'`,
        [conversationId, user.id, guestSessionId ?? null],
      )
      if (!conversation.rowCount) throw new Error('Conversation not found for this account')
      if (args.orderId) {
        const order = user.role === 'buyer'
          ? await pool.query(
            `SELECT id FROM orders WHERE id = $1 AND buyer_id = $2`,
            [args.orderId, user.id],
          )
          : await pool.query(
            `SELECT o.id FROM orders o JOIN vendors v ON v.id = o.vendor_id
             WHERE o.id = $1 AND v.owner_user_id = $2`,
            [args.orderId, user.id],
          )
        if (!order.rowCount) return { created: false, message: 'That order is not available in your account.' }
      }
      const result = await pool.query(
        `INSERT INTO ai_support_tickets (user_id, conversation_id, category, subject, description, order_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, status`,
        [user.id, conversationId, args.category, args.subject, args.description, args.orderId ?? null],
      )
      return { created: true, ticket: result.rows[0] }
    }
    default:
      throw new Error(`Tool ${name} is not allowlisted`)
  }
}
