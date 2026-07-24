// ============================================================
// mePOS Platform — Permission & RBAC System
// ============================================================

import { USER_ROLES, ROLE_HIERARCHY, hasMinRole, getRolesAtOrAbove, PLATFORM_ROLES, PLATFORM_ROLE_HIERARCHY, hasMinPlatformRole, getPlatformRolesAtOrAbove } from '@mepos/constants'

// ── Permission Definitions ──

/**
 * Permission matrix: defines which roles can perform which actions.
 * Structure: { domain: { action: { minRole, conditions } } }
 */
export const PERMISSIONS = {
  inventory: {
    view: { minRole: USER_ROLES.COOK },
    edit: { minRole: USER_ROLES.MANAGER },
    adjust: { minRole: USER_ROLES.ADMIN },
    delete: { minRole: USER_ROLES.ADMIN },
  },
  suppliers: {
    view: { minRole: USER_ROLES.MANAGER },
    create: { minRole: USER_ROLES.MANAGER },
    edit: { minRole: USER_ROLES.MANAGER },
    archive: { minRole: USER_ROLES.ADMIN },
    delete: { minRole: USER_ROLES.ADMIN },
  },
  purchases: {
    view: { minRole: USER_ROLES.COOK },
    create: { minRole: USER_ROLES.MANAGER },
    submit: { minRole: USER_ROLES.MANAGER },
    approve: { minRole: USER_ROLES.ADMIN },
    reject: { minRole: USER_ROLES.MANAGER },
    cancel: { minRole: USER_ROLES.MANAGER },
    delete: { minRole: USER_ROLES.ADMIN },
  },
  batches: {
    view: { minRole: USER_ROLES.COOK },
    consume: { minRole: USER_ROLES.MANAGER },
    transfer: { minRole: USER_ROLES.MANAGER },
    split: { minRole: USER_ROLES.ADMIN },
    adjust: { minRole: USER_ROLES.ADMIN },
    discard: { minRole: USER_ROLES.MANAGER },
  },
  inventory_counts: {
    view: { minRole: USER_ROLES.MANAGER },
    create: { minRole: USER_ROLES.MANAGER },
    start: { minRole: USER_ROLES.MANAGER },
    complete: { minRole: USER_ROLES.MANAGER },
    approve: { minRole: USER_ROLES.ADMIN },
    cancel: { minRole: USER_ROLES.ADMIN },
  },
  price_history: {
    view: { minRole: USER_ROLES.MANAGER },
    record: { minRole: USER_ROLES.MANAGER },
  },
  transfers: {
    view: { minRole: USER_ROLES.COOK },
    request: { minRole: USER_ROLES.COOK },
    approve: { minRole: USER_ROLES.MANAGER },
    reject: { minRole: USER_ROLES.MANAGER },
  },
  losses: {
    view: { minRole: USER_ROLES.COOK },
    declare: { minRole: USER_ROLES.MANAGER },
    delete: { minRole: USER_ROLES.ADMIN },
  },
  recipes: {
    view: { minRole: USER_ROLES.COOK },
    create: { minRole: USER_ROLES.ADMIN },
    edit: { minRole: USER_ROLES.ADMIN },
    delete: { minRole: USER_ROLES.ADMIN },
  },
  forecast: {
    view: { minRole: USER_ROLES.ADMIN },
  },
  users: {
    view: { minRole: USER_ROLES.MANAGER },
    create: { minRole: USER_ROLES.ADMIN },
    edit: { minRole: USER_ROLES.ADMIN },
    delete: { minRole: USER_ROLES.ADMIN },
  },
  settings: {
    view: { minRole: USER_ROLES.ADMIN },
    edit: { minRole: USER_ROLES.ADMIN },
  },
  tenants: {
    view: { minRole: USER_ROLES.PLATFORM_ADMIN },
    edit: { minRole: USER_ROLES.PLATFORM_ADMIN },
    manage: { minRole: USER_ROLES.PLATFORM_ADMIN },
  },
  agents: {
    view: { minRole: USER_ROLES.ADMIN },
    manage: { minRole: USER_ROLES.ADMIN },
  },
  journal: {
    view: { minRole: USER_ROLES.ADMIN },
    export: { minRole: USER_ROLES.ADMIN },
  },
  notifications: {
    view: { minRole: USER_ROLES.COOK },
    manage: { minRole: USER_ROLES.COOK },
  },
  mappings: {
    view: { minRole: USER_ROLES.ADMIN },
    edit: { minRole: USER_ROLES.ADMIN },
  },
}

// ── Platform Permission Definitions (Backoffice) ──
export const PLATFORM_PERMISSIONS = {
  tenants: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    create: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
    edit: { minRole: PLATFORM_ROLES.SUPPORT },
    suspend: { minRole: PLATFORM_ROLES.SUPPORT },
    reactivate: { minRole: PLATFORM_ROLES.SUPPORT },
    delete: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
    impersonate: { minRole: PLATFORM_ROLES.SUPPORT },
    manage_features: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
  },
  subscriptions: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    create: { minRole: PLATFORM_ROLES.SALES },
    edit: { minRole: PLATFORM_ROLES.SALES },
    extend: { minRole: PLATFORM_ROLES.SALES },
    cancel: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
    view_invoices: { minRole: PLATFORM_ROLES.FINANCE },
  },
  plans: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    create: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
    edit: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
    delete: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
  },
  platform_users: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    create: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
    edit: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
    delete: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
    invite: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
  },
  platform_roles: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    manage: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
  },
  agents: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    manage: { minRole: PLATFORM_ROLES.SUPPORT },
  },
  products: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    manage: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
  },
  platform_analytics: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    export: { minRole: PLATFORM_ROLES.SALES },
  },
  system_health: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    manage: { minRole: PLATFORM_ROLES.DEVELOPER },
  },
  audit_logs: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    export: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
  },
  feature_flags: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    manage: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
  },
  ai_usage: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    export: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
  },
  support_center: {
    view: { minRole: PLATFORM_ROLES.SUPPORT },
    impersonate: { minRole: PLATFORM_ROLES.SUPPORT },
    view_sessions: { minRole: PLATFORM_ROLES.SUPPORT },
    view_logs: { minRole: PLATFORM_ROLES.SUPPORT },
  },
  notifications_center: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    create: { minRole: PLATFORM_ROLES.SUPPORT },
    manage: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
  },
  platform_settings: {
    view: { minRole: PLATFORM_ROLES.READ_ONLY },
    edit: { minRole: PLATFORM_ROLES.SUPER_ADMIN },
  },
}

// ── Platform Permission Check Functions ──

export function canPlatform(user, domain, action) {
  if (!user) return false
  const domainPerms = PLATFORM_PERMISSIONS[domain]
  if (!domainPerms) return false
  const actionPerm = domainPerms[action]
  if (!actionPerm) return false
  return hasMinPlatformRole(user.role, actionPerm.minRole)
}

export function getPermissionsForPlatformRole(role) {
  const result = []
  for (const [domain, actions] of Object.entries(PLATFORM_PERMISSIONS)) {
    for (const [action, permission] of Object.entries(actions)) {
      if (hasMinPlatformRole(role, permission.minRole)) {
        result.push(`${domain}.${action}`)
      }
    }
  }
  return result
}

export function getPlatformUserPermissions(user) {
  if (!user) return []
  return getPermissionsForPlatformRole(user.role)
}

export function canAccessPlatformRoute(user, routeMeta) {
  if (!user && routeMeta?.requiresAuth) return false
  if (!user) return true
  if (routeMeta?.requiresPlatformAdmin && !hasMinPlatformRole(user.role, PLATFORM_ROLES.READ_ONLY)) return false
  if (routeMeta?.requiresSuperAdmin && user.role !== PLATFORM_ROLES.SUPER_ADMIN) return false
  if (routeMeta?.requiresSupport && !hasMinPlatformRole(user.role, PLATFORM_ROLES.SUPPORT)) return false
  return true
}

// ── Permission Check Functions ──

/**
 * Check if a user has permission for a specific action
 */
export function can(user, domain, action) {
  if (!user) return false
  const domainPerms = PERMISSIONS[domain]
  if (!domainPerms) return false

  const actionPerm = domainPerms[action]
  if (!actionPerm) return false

  return hasMinRole(user.role, actionPerm.minRole)
}

/**
 * Check if a user can view financial data (admin only by default)
 */
export function canViewFinancials(user) {
  return user?.role === USER_ROLES.ADMIN || user?.role === USER_ROLES.PLATFORM_ADMIN
}

/**
 * Check if a user can manage other users (admin only)
 */
export function canManageUsers(user) {
  return user?.role === USER_ROLES.ADMIN || user?.role === USER_ROLES.PLATFORM_ADMIN
}

/**
 * Get all permissions for a given user role
 */
export function getPermissionsForRole(role) {
  const result = []
  for (const [domain, actions] of Object.entries(PERMISSIONS)) {
    for (const [action, permission] of Object.entries(actions)) {
      if (hasMinRole(role, permission.minRole)) {
        result.push(`${domain}.${action}`)
      }
    }
  }
  return result
}

/**
 * Get all permission strings for a user
 */
export function getUserPermissions(user) {
  if (!user) return []
  return getPermissionsForRole(user.role)
}

// ── Navigation Guards (Vue Router) ──

/**
 * Check if a user can access a route based on its meta requirements
 */
export function canAccessRoute(user, routeMeta) {
  if (!user && routeMeta?.requiresAuth) return false
  if (!user) return true

  if (routeMeta?.requiresAdmin && !hasMinRole(user.role, USER_ROLES.ADMIN)) return false
  if (routeMeta?.requiresManager && !hasMinRole(user.role, USER_ROLES.MANAGER)) return false
  if (routeMeta?.cookOnly && user.role !== USER_ROLES.COOK) return false
  if (routeMeta?.notForCook && user.role === USER_ROLES.COOK) return false
  if (routeMeta?.requiresPlatformAdmin && user.role !== USER_ROLES.PLATFORM_ADMIN) return false

  return true
}

// ── Role Helpers ──

/**
 * Get all roles that can access a specific permission
 */
export function getRolesForPermission(domain, action) {
  const domainPerms = PERMISSIONS[domain]
  if (!domainPerms) return []
  const actionPerm = domainPerms[action]
  if (!actionPerm) return []
  return getRolesAtOrAbove(actionPerm.minRole)
}

/**
 * Check if one role is higher than another
 */
export function isRoleHigher(roleA, roleB) {
  return (ROLE_HIERARCHY[roleA] || 0) > (ROLE_HIERARCHY[roleB] || 0)
}

/**
 * Check if one role is equal or higher to another
 */
export function isRoleAtLeast(roleA, roleB) {
  return (ROLE_HIERARCHY[roleA] || 0) >= (ROLE_HIERARCHY[roleB] || 0)
}

export default {
  can,
  canViewFinancials,
  canManageUsers,
  getPermissionsForRole,
  getUserPermissions,
  canAccessRoute,
  getRolesForPermission,
  isRoleHigher,
  isRoleAtLeast,
  PERMISSIONS,
}
