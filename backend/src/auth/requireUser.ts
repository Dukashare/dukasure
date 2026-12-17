import type { NextFunction, Request, Response } from 'express'
import { pool } from '../db/pool.js'
import { verifyFirebaseToken } from './firebase.js'

export type UserRole = 'buyer' | 'vendor' | 'operations'
export type ApiUser = {
  id: string
  firebaseUid: string
  email: string | null
  displayName: string | null
  role: UserRole
}

declare global {
  namespace Express {
    interface Request {
      user?: ApiUser
    }
  }
}

export async function requireUser(req: Request, res: Response, next: NextFunction) {
  const authorization = req.header('authorization')
  const match = authorization?.match(/^Bearer\s+(.+)$/i)
  if (!match) {
    res.status(401).json({ error: 'Authentication required' })
    return
  }

  try {
    const decoded = await verifyFirebaseToken(match[1])
    const result = await pool.query<ApiUser>(
      `INSERT INTO users (firebase_uid, email, display_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (firebase_uid) DO UPDATE
       SET email = COALESCE(EXCLUDED.email, users.email),
           display_name = COALESCE(EXCLUDED.display_name, users.display_name),
           updated_at = now()
       RETURNING id, firebase_uid AS "firebaseUid", email, display_name AS "displayName", role`,
      [decoded.uid, decoded.email ?? null, decoded.name ?? null],
    )
    req.user = result.rows[0]
    next()
  } catch (error) {
    if (isFirebaseTokenError(error)) {
      res.status(401).json({ error: 'Invalid or expired authentication token' })
      return
    }
    next(error)
  }
}

export async function optionalRequireUser(req: Request, res: Response, next: NextFunction) {
  const authorization = req.header('authorization')
  if (!authorization) {
    next()
    return
  }
  const match = authorization?.match(/^Bearer\s+(.+)$/i)
  if (!match) {
    res.status(401).json({ error: 'Invalid authorization header' })
    return
  }
  try {
    const decoded = await verifyFirebaseToken(match[1])
    const result = await pool.query<ApiUser>(
      `INSERT INTO users (firebase_uid, email, display_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (firebase_uid) DO UPDATE
       SET email = COALESCE(EXCLUDED.email, users.email),
           display_name = COALESCE(EXCLUDED.display_name, users.display_name),
           updated_at = now()
       RETURNING id, firebase_uid AS "firebaseUid", email, display_name AS "displayName", role`,
      [decoded.uid, decoded.email ?? null, decoded.name ?? null],
    )
    req.user = result.rows[0]
    next()
  } catch (error) {
    if (isFirebaseTokenError(error)) {
      res.status(401).json({ error: 'Invalid or expired authentication token' })
      return
    }
    next(error)
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' })
      return
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' })
      return
    }
    next()
  }
}

function isFirebaseTokenError(error: unknown) {
  return error instanceof Error && (
    error.name === 'FirebaseAuthError'
    || error.message.includes('Decoding Firebase ID token failed')
    || error.message.includes('Firebase ID token has expired')
  )
}
