import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db/pool.js'
import { requireUser } from '../auth/requireUser.js'

export const usersRouter = Router()

usersRouter.get('/me', requireUser, (req, res) => {
  res.json({ user: req.user })
})

const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(120).optional(),
}).strict()

usersRouter.patch('/me', requireUser, async (req, res, next) => {
  const parsed = profileSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile update', details: parsed.error.flatten() })
    return
  }
  if (parsed.data.displayName === undefined) {
    res.json({ user: req.user })
    return
  }

  try {
    const result = await pool.query<{ id: string; firebaseUid: string; email: string | null; displayName: string | null; role: string }>(
      `UPDATE users SET display_name = $1, updated_at = now() WHERE id = $2
       RETURNING id, firebase_uid AS "firebaseUid", email, display_name AS "displayName", role`,
      [parsed.data.displayName, req.user!.id],
    )
    if (!result.rowCount) {
      res.status(404).json({ error: 'User not found' })
      return
    }
    res.json({ user: result.rows[0] })
  } catch (error) {
    next(error)
  }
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
