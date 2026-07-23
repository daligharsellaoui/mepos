// ============================================================
// mePOS Platform — Authentication & Session Management
// ============================================================
// Pure functions that accept their dependencies as parameters.
// This is module-system agnostic (works in ESM and CJS),
// testable, and backward compatible.
//
// Backend usage:
//   import jwt from 'jsonwebtoken'
//   import bcrypt from 'bcryptjs'
//   import { signToken, hashPassword } from '@mepos/auth'
//   const token = signToken(user, jwt)
//   const hash = await hashPassword(password, bcrypt)
//
// Frontend usage:
//   import { getStoredToken, storeSession, isLoggedIn } from '@mepos/auth'

import { STORAGE_KEYS, USER_ROLES } from '@mepos/constants'

const SALT_ROUNDS = 12
const JWT_EXPIRES_IN = '24h'
const getJwtSecret = () => process.env.JWT_SECRET || 'mepos_jwt_dev_secret_change_in_production'

// ── Password Hashing (Backend) ──

/**
 * Hash a plaintext password (async)
 * @param {string} password - Plaintext password
 * @param {object} bcrypt - bcryptjs module instance
 * @returns {Promise<string>} Hashed password
 */
export function hashPassword(password, bcrypt) {
  return bcrypt.hash(password, SALT_ROUNDS)
}

/**
 * Verify a password against a hash (async)
 * @param {string} password - Plaintext password
 * @param {string} hash - Stored bcrypt hash
 * @param {object} bcrypt - bcryptjs module instance
 * @returns {Promise<boolean>} Whether password matches
 */
export function verifyPassword(password, hash, bcrypt) {
  return bcrypt.compare(password, hash)
}

// ── JWT (Backend) ──

/**
 * Sign a JWT token for a user
 * @param {object} user - User object with id, username, role, tenantId
 * @param {object} jwt - jsonwebtoken module instance
 * @param {string} [secret] - JWT secret (defaults to env var)
 * @returns {string} Signed JWT token
 */
export function signToken(user, jwt, secret) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
      tenantId: user.tenantId,
    },
    secret || getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN }
  )
}

/**
 * Verify and decode a JWT token
 * @param {string} token - JWT token
 * @param {object} jwt - jsonwebtoken module instance
 * @param {string} [secret] - JWT secret (defaults to env var)
 * @returns {object} Decoded token payload
 */
export function verifyToken(token, jwt, secret) {
  return jwt.verify(token, secret || getJwtSecret())
}

// ── Session Management (Frontend) ──

export function getStoredToken() {
  try { return localStorage.getItem(STORAGE_KEYS.TOKEN) }
  catch { return null }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function storeSession(user, token) {
  try {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user))
    localStorage.setItem(STORAGE_KEYS.TOKEN, token)
  } catch { /* unavailable */ }
}

export function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEYS.TOKEN)
    localStorage.removeItem(STORAGE_KEYS.USER)
  } catch { /* unavailable */ }
}

export function isLoggedIn() {
  return !!getStoredToken() && !!getStoredUser()
}

// ── Role Checks ──

export function isAdmin(user) { return user?.role === USER_ROLES.ADMIN }
export function isManager(user) { return user?.role === USER_ROLES.MANAGER }
export function isCook(user) { return user?.role === USER_ROLES.COOK }
export function isPlatformAdmin(user) { return user?.role === USER_ROLES.PLATFORM_ADMIN }

// ── Helpers ──

export function toSafeUser(user) {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    first_name: user.first_name || '',
    last_name: user.last_name || '',
    tenantId: user.tenant_id || user.tenantId || undefined,
  }
}

export default {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  getStoredToken,
  getStoredUser,
  storeSession,
  clearSession,
  isLoggedIn,
  isAdmin,
  isManager,
  isCook,
  isPlatformAdmin,
  toSafeUser,
}
