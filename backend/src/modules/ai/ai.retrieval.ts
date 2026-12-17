import { pool } from '../../db/pool.js'

export type KnowledgeResult = {
  slug: string
  title: string
  source: string
  content: string
}

export async function retrieveKnowledge(query: string, audience: 'public' | 'buyer' | 'vendor' | 'operations' = 'public', limit = 4) {
  const result = await pool.query<KnowledgeResult & { audience: string }>(
    `SELECT slug, title, source, content, audience
     FROM ai_knowledge_documents
     WHERE (audience = 'public' OR audience = $2 OR $2 = 'operations')
       AND (
         search_vector @@ plainto_tsquery('english', $1)
         OR title ILIKE '%' || $1 || '%'
       )
     ORDER BY ts_rank(search_vector, plainto_tsquery('english', $1)) DESC, title
     LIMIT $3`,
    [query.slice(0, 200), audience, limit],
  )
  return result.rows
}
