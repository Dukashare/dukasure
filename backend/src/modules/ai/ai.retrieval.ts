import { pool } from '../../db/pool.js'

export type KnowledgeResult = {
  slug: string
  title: string
  source: string
  content: string
}

const swahiliKnowledgeAliases: Array<[RegExp, string]> = [
  [/\bbidhaa\b/i, 'product'],
  [/\bmuuzaji\b|\bkuuza\b|\buuzaji\b|\bkujiandikisha\b/i, 'vendor seller verification listing'],
  [/\bmnunuzi\b/i, 'buyer'],
  [/\bnunua\b|\bkununua\b/i, 'buyer order checkout'],
  [/\bagizo\b/i, 'order'],
  [/\bmalipo\b|\bkulipa\b|\blipa\b/i, 'payment mpesa'],
  [/\bbei\b|\bgharama\b/i, 'price cost'],
  [/\buhifadhi\b/i, 'escrow'],
  [/\busafirishaji\b|\butoaji\b/i, 'delivery'],
  [/\bmarejesho\b|\brudisha\b/i, 'refund'],
  [/\bmzozo\b|\bmigogoro\b/i, 'dispute'],
  [/\bmsaada\b/i, 'support'],
  [/\bakaunti\b/i, 'account'],
  [/\bthibitisho\b|\bhakiki\b/i, 'verification'],
  [/\bmapato\b|\bkipato\b/i, 'vendor earnings settlement'],
  [/\bdaraja\b/i, 'quality grade'],
]

export function expandKnowledgeQuery(query: string) {
  const normalized = query.trim().slice(0, 200)
  const aliases = swahiliKnowledgeAliases
    .filter(([pattern]) => pattern.test(normalized))
    .map(([, alias]) => alias)
  return `${normalized} ${aliases.join(' ')}`.trim().slice(0, 260)
}

export function getKnowledgeSearchQueries(query: string) {
  const normalized = query.trim().slice(0, 200)
  const aliases = swahiliKnowledgeAliases
    .filter(([pattern]) => pattern.test(normalized))
    .flatMap(([, alias]) => alias.split(/\s+/))
  return [...new Set([normalized, ...aliases].filter(Boolean))].slice(0, 20)
}

export async function retrieveKnowledge(query: string, audience: 'public' | 'buyer' | 'vendor' | 'operations' = 'public', limit = 4) {
  const searchQueries = getKnowledgeSearchQueries(query)
  const result = await pool.query<KnowledgeResult & { audience: string }>(
    `    WITH search_queries AS (
      SELECT unnest($1::text[]) AS term
     )
     SELECT document.slug, document.title, document.source, document.content, document.audience
     FROM ai_knowledge_documents AS document
     WHERE (document.audience = 'public' OR document.audience = $2 OR $2 = 'operations')
       AND EXISTS (
         SELECT 1
         FROM search_queries
         WHERE document.search_vector @@ plainto_tsquery('english', search_queries.term)
           OR document.title ILIKE '%' || search_queries.term || '%'
       )
     ORDER BY (
       SELECT COALESCE(MAX(ts_rank(document.search_vector, plainto_tsquery('english', search_queries.term))), 0)
       FROM search_queries
     ) DESC, document.title
     LIMIT $3`,
    [searchQueries, audience, limit],
  )
  return result.rows
}
