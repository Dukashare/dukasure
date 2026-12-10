import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db/pool.js'
import { requireUser } from '../auth/requireUser.js'

export const notificationsRouter = Router()

// List notifications for the signed-in user.
notificationsRouter.get('/', requireUser, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, type, title, body, entity_type AS "entityType", entity_id AS "entityId",
              read_at AS "readAt", created_at AS "createdAt"
       FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [req.user!.id],
    )
    res.json({ notifications: result.rows })
  } catch (error) {
    next(error)
  }
})

// Mark a notification as read.
notificationsRouter.patch('/:id/read', requireUser, async (req, res, next) => {
  const id = z.string().uuid().safeParse(req.params.id)
  if (!id.success) {
    res.status(400).json({ error: 'Invalid notification ID' })
    return
  }

  try {
    const result = await pool.query(
      `UPDATE notifications SET read_at = now() WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id.data, req.user!.id],
    )
    if (!result.rowCount) {
      res.status(404).json({ error: 'Notification not found' })
      return
    }
    res.json({ id: result.rows[0].id, read: true })
  } catch (error) {
    next(error)
  }
})

// Mark all as read.
notificationsRouter.post('/read-all', requireUser, async (req, res, next) => {
  try {
    await pool.query(
      `UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL`,
      [req.user!.id],
    )
    res.json({ ok: true })
  } catch (error) {
    next(error)
  }
})
