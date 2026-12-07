import { Router } from 'express'
import { requireUser } from '../auth/requireUser.js'

export const usersRouter = Router()

usersRouter.get('/me', requireUser, (req, res) => {
  res.json({ user: req.user })
})
