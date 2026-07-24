import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { PLATFORM_ROLES, PLATFORM_ROLE_HIERARCHY } from '@mepos/constants'
import { getDB } from '../database/index.js'

const JWT_SECRET = process.env.JWT_SECRET || 'mepos-backoffice-secret-key-2024'

export interface AuthenticatedRequest extends Request {
  platformUser?: {
    id: number
    email: string
    role: string
  }
}

export function platformAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ status: 'error', message: 'Missing or invalid token' })
    return
  }

  const token = authHeader.slice(7)
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: number; email: string; role: string }
    const db = getDB()
    const user = db.platformUsers.find(u => u.id === decoded.id && u.is_active)
    if (!user) {
      res.status(401).json({ status: 'error', message: 'User not found or inactive' })
      return
    }
    req.platformUser = { id: user.id, email: user.email, role: user.role }
    next()
  } catch {
    res.status(401).json({ status: 'error', message: 'Invalid or expired token' })
  }
}

export function requirePlatformRole(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.platformUser) {
      res.status(401).json({ status: 'error', message: 'Not authenticated' })
      return
    }
    const hasRole = roles.some(r => (PLATFORM_ROLE_HIERARCHY[req.platformUser!.role] || 0) >= (PLATFORM_ROLE_HIERARCHY[r] || 0))
    if (!hasRole) {
      res.status(403).json({ status: 'error', message: 'Insufficient permissions' })
      return
    }
    next()
  }
}
