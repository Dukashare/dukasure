import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db/pool.js'
import { requireUser } from '../auth/requireUser.js'

export const usersRouter = Router()

usersRouter.get('/me', requireUser, (req, res) => {
  res.json({ user: req.user })
})

const roleSchema = z.object({
  role: z.enum(['buyer', 'vendor']),
})

usersRouter.post('/role', requireUser, async (req, res, next) => {
  const parsed = roleSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid role', details: parsed.error.flatten() })
    return
  }

  try {
    const result = await pool.query<{ id: string; role: string }>(
      `UPDATE users SET role = $1, updated_at = now() WHERE id = $2 RETURNING id, role`,
      [parsed.data.role, req.user!.id],
    )
    if (!result.rowCount) {
      res.status(404).json({ error: 'User not found' })
      return
    }
    res.json({ role: result.rows[0].role })
  } catch (error) {
    next(error)
  }
})
