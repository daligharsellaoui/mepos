// ============================================================
// mePOS Platform — Shared Constants & Enums
// ============================================================

// ── User Roles ──
export const USER_ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  COOK: 'cook',
  PLATFORM_ADMIN: 'platform_admin',
}

export const VALID_USER_ROLES = Object.values(USER_ROLES)

export const ROLE_HIERARCHY = {
  [USER_ROLES.PLATFORM_ADMIN]: 4,
  [USER_ROLES.ADMIN]: 3,
  [USER_ROLES.MANAGER]: 2,
  [USER_ROLES.COOK]: 1,
}

export function hasMinRole(userRole, minRole) {
  return (ROLE_HIERARCHY[userRole] || 0) >= (ROLE_HIERARCHY[minRole] || 0)
}

export function getRolesAtOrAbove(minRole) {
  const min = ROLE_HIERARCHY[minRole]
  if (min === undefined) return []
  return Object.entries(ROLE_HIERARCHY)
    .filter(([, level]) => level >= min)
    .map(([role]) => role)
}

// ── Platform Roles (for Backoffice) ──
export const PLATFORM_ROLES = {
  SUPER_ADMIN: 'super_admin',
  SUPPORT: 'support',
  SALES: 'sales',
  FINANCE: 'finance',
  DEVELOPER: 'developer',
  READ_ONLY: 'read_only',
}

export const VALID_PLATFORM_ROLES = Object.values(PLATFORM_ROLES)

export const PLATFORM_ROLE_HIERARCHY = {
  [PLATFORM_ROLES.SUPER_ADMIN]: 5,
  [PLATFORM_ROLES.SUPPORT]: 4,
  [PLATFORM_ROLES.SALES]: 3,
  [PLATFORM_ROLES.FINANCE]: 3,
  [PLATFORM_ROLES.DEVELOPER]: 3,
  [PLATFORM_ROLES.READ_ONLY]: 1,
}

export function hasMinPlatformRole(userRole, minRole) {
  return (PLATFORM_ROLE_HIERARCHY[userRole] || 0) >= (PLATFORM_ROLE_HIERARCHY[minRole] || 0)
}

export function getPlatformRolesAtOrAbove(minRole) {
  const min = PLATFORM_ROLE_HIERARCHY[minRole]
  if (min === undefined) return []
  return Object.entries(PLATFORM_ROLE_HIERARCHY)
    .filter(([, level]) => level >= min)
    .map(([role]) => role)
}

// ── Department Stock Types ──
export const STOCK_TYPES = {
  ISOLATED: 'isolated',
  INHERITED: 'inherited',
}

// ── Stock Movement Types ──
export const MOVEMENT_TYPES = {
  PURCHASE: 'purchase',
  TRANSFER_IN: 'transfer_in',
  TRANSFER_OUT: 'transfer_out',
  SALE_DEDUCTION: 'sale_deduction',
  LOSS: 'loss',
  RECONCILIATION: 'reconciliation',
}

// ── Transfer Request Status ──
export const TRANSFER_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
}

// ── Tenant Status ──
export const TENANT_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  TRIAL: 'trial',
  CANCELLED: 'cancelled',
}

// ── Agent Status ──
export const AGENT_STATUS = {
  ONLINE: 'online',
  OFFLINE: 'offline',
  ERROR: 'error',
  DISABLED: 'disabled',
}

// ── Agent Health ──
export const AGENT_HEALTH = {
  HEALTHY: 'healthy',
  DEGRADED: 'degraded',
  UNHEALTHY: 'unhealthy',
}

// ── Supplier Status ──
export const SUPPLIER_STATUS = {
  ACTIVE: 'active',
  ARCHIVED: 'archived',
}

// ── Purchase Order Status ──
export const PO_STATUS = {
  DRAFT: 'draft',
  PENDING_APPROVAL: 'pending_approval',
  APPROVED: 'approved',
  ORDERED: 'ordered',
  PARTIALLY_RECEIVED: 'partially_received',
  RECEIVED: 'received',
  CANCELLED: 'cancelled',
  CLOSED: 'closed',
}

export const PO_LIFECYCLE = {
  [PO_STATUS.DRAFT]: [PO_STATUS.PENDING_APPROVAL, PO_STATUS.CANCELLED],
  [PO_STATUS.PENDING_APPROVAL]: [PO_STATUS.APPROVED, PO_STATUS.REJECTED, PO_STATUS.CANCELLED],
  [PO_STATUS.APPROVED]: [PO_STATUS.ORDERED, PO_STATUS.CANCELLED],
  [PO_STATUS.ORDERED]: [PO_STATUS.PARTIALLY_RECEIVED, PO_STATUS.RECEIVED, PO_STATUS.CANCELLED],
  [PO_STATUS.PARTIALLY_RECEIVED]: [PO_STATUS.RECEIVED, PO_STATUS.CANCELLED],
  [PO_STATUS.RECEIVED]: [PO_STATUS.CLOSED],
  [PO_STATUS.CANCELLED]: [],
  [PO_STATUS.CLOSED]: [],
}

// ── Batch Status ──
export const BATCH_STATUS = {
  ACTIVE: 'active',
  PARTIALLY_CONSUMED: 'partially_consumed',
  CONSUMED: 'consumed',
  EXPIRED: 'expired',
  DISCARDED: 'discarded',
  TRANSFERRED: 'transferred',
  ADJUSTED: 'adjusted',
}

// ── Batch Movement Types ──
export const BATCH_MOVEMENT_TYPES = {
  RECEPTION: 'reception',
  CONSUMPTION: 'consumption',
  TRANSFER_OUT: 'transfer_out',
  TRANSFER_IN: 'transfer_in',
  SPLIT_OUT: 'split_out',
  SPLIT_IN: 'split_in',
  ADJUSTMENT: 'adjustment',
  DISCARD: 'discard',
  EXPIRED: 'expired',
}

// ── Inventory Count Status ──
export const COUNT_STATUS = {
  DRAFT: 'draft',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  APPROVED: 'approved',
  CANCELLED: 'cancelled',
}

// ── Price History Source ──
export const PRICE_SOURCE = {
  MANUAL: 'manual',
  PURCHASE: 'purchase',
  IMPORT: 'import',
  ADJUSTMENT: 'adjustment',
}

// ── Notification Types ──
export const NOTIFICATION_TYPES = {
  INFORMATION: 'information',
  SUCCESS: 'success',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical',
  SYSTEM: 'system',
  SYNCHRONIZATION: 'synchronization',
  INVENTORY: 'inventory',
  TRANSFER: 'transfer',
  PURCHASE: 'purchase',
  RECIPE: 'recipe',
  LOSS: 'loss',
  SECURITY: 'security',
  USER: 'user',
  SETTINGS: 'settings',
}

// ── Notification Priority ──
export const NOTIFICATION_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
}

// ── Activity Journal Sources ──
export const JOURNAL_SOURCES = {
  WEB_APPLICATION: 'web_application',
  LEGACY_POS_AGENT: 'legacy_pos_agent',
  API: 'api',
  SYNCHRONIZATION_SERVICE: 'synchronization_service',
  SYSTEM: 'system',
  SCHEDULER: 'scheduler',
  FORECAST_ENGINE: 'forecast_engine',
}

// ── Activity Journal Severity ──
export const JOURNAL_SEVERITY = {
  INFO: 'info',
  NOTICE: 'notice',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical',
}

// ── Invoice Status ──
export const INVOICE_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  OVERDUE: 'overdue',
  CANCELLED: 'cancelled',
}

// ── Purchase Return Status ──
export const RETURN_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
}

// ── Adjustment Status ──
export const ADJUSTMENT_STATUS = {
  PENDING: 'pending',
  APPLIED: 'applied',
  SKIPPED: 'skipped',
}

// ── Connector Types ──
export const CONNECTOR_TYPES = {
  DATABASE: 'database',
  API: 'api',
}

// ── Subscription Plans ──
export const SUBSCRIPTION_PLANS = {
  STARTER: 'starter',
  GROWTH: 'growth',
  ENTERPRISE: 'enterprise',
}

// ── Platform Plan Tiers ──
export const PLAN_TIERS = {
  STARTER: 'starter',
  PROFESSIONAL: 'professional',
  ENTERPRISE: 'enterprise',
  CUSTOM: 'custom',
}

export const VALID_PLAN_TIERS = Object.values(PLAN_TIERS)

// ── Subscription Status ──
export const SUBSCRIPTION_STATUS = {
  TRIAL: 'trial',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
  PAYMENT_PENDING: 'payment_pending',
}

export const VALID_SUBSCRIPTION_STATUS = Object.values(SUBSCRIPTION_STATUS)

// ── Notification Categories ──
export const NOTIFICATION_CATEGORIES = [
  'inventory',
  'transfer',
  'purchase',
  'loss',
  'recipe',
  'sync',
  'agent',
  'system',
  'security',
  'user',
  'settings',
  'general',
]

// ── Setting Categories ──
export const SETTING_CATEGORIES = {
  RESTAURANT: 'restaurant',
  SYNC: 'sync',
  NOTIFICATION: 'notification',
  INVENTORY: 'inventory',
  GENERAL: 'general',
}

// ── Consumption Strategies ──
export const CONSUMPTION_STRATEGIES = {
  FEFO: 'fefo',
  FIFO: 'fifo',
}

// ── Mapping Statuses ──
export const MAPPING_STATUS = {
  UNMAPPED: 'unmapped',
  MAPPED: 'mapped',
  AUTO_MAPPED: 'auto_mapped',
  CONFLICT: 'conflict',
}

// ── Event Names (mirrors Events enum from event.service.ts) ──
export const EVENTS = {
  // Ingredient events
  INGREDIENT_CREATED: 'ingredient.created',
  INGREDIENT_UPDATED: 'ingredient.updated',
  INGREDIENT_DELETED: 'ingredient.deleted',

  // Recipe events
  RECIPE_CREATED: 'recipe.created',
  RECIPE_UPDATED: 'recipe.updated',
  RECIPE_DELETED: 'recipe.deleted',
  RECIPE_COST_CHANGED: 'recipe.cost_changed',

  // Stock events
  STOCK_ADJUSTED: 'stock.adjusted',
  STOCK_LOW: 'stock.low',
  STOCK_OUT: 'stock.out',
  STOCK_CRITICAL: 'stock.critical',
  STOCK_RECOVERED: 'stock.recovered',

  // Loss events
  LOSS_DECLARED: 'loss.declared',
  LOSS_LARGE: 'loss.large',

  // Transfer events
  TRANSFER_REQUESTED: 'transfer.requested',
  TRANSFER_APPROVED: 'transfer.approved',
  TRANSFER_REJECTED: 'transfer.rejected',
  TRANSFER_COMPLETED: 'transfer.completed',

  // Sync events
  SYNC_STARTED: 'sync.started',
  SYNC_COMPLETED: 'sync.completed',
  SYNC_FAILED: 'sync.failed',
  SYNC_RETRY_SUCCEEDED: 'sync.retry.succeeded',
  DUPLICATE_TICKET: 'sync.duplicate.ticket',

  // Agent events
  AGENT_CONNECTED: 'agent.connected',
  AGENT_DISCONNECTED: 'agent.disconnected',
  AGENT_RECONNECTED: 'agent.reconnected',
  AGENT_HEARTBEAT_MISSING: 'agent.heartbeat.missing',

  // User events
  USER_LOGIN: 'user.login',
  USER_LOGOUT: 'user.logout',
  USER_LOGIN_FAILED: 'user.login.failed',
  USER_PASSWORD_CHANGED: 'user.password.changed',
  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_ROLE_CHANGED: 'user.role_changed',
  USER_DISABLED: 'user.disabled',

  // Tenant events
  TENANT_CREATED: 'tenant.created',
  TENANT_UPDATED: 'tenant.updated',
  TENANT_SETTINGS_CHANGED: 'tenant.settings_changed',
  SETTINGS_UPDATED: 'settings.updated',

  // Supplier events
  SUPPLIER_CREATED: 'supplier.created',
  SUPPLIER_UPDATED: 'supplier.updated',
  SUPPLIER_ARCHIVED: 'supplier.archived',
  SUPPLIER_RESTORED: 'supplier.restored',
  SUPPLIER_DELETED: 'supplier.deleted',
  PREFERRED_SUPPLIER_CHANGED: 'supplier.preferred.changed',
  SUPPLIER_PERFORMANCE_CHANGED: 'supplier.performance.changed',

  // Import events
  IMPORT_STARTED: 'import.started',
  IMPORT_COMPLETED: 'import.completed',
  IMPORT_FAILED: 'import.failed',

  // Mapping events
  MAPPING_CREATED: 'mapping.created',
  MAPPING_UPDATED: 'mapping.updated',
  MAPPING_DELETED: 'mapping.deleted',
  MAPPING_AUTO_MATCHED: 'mapping.auto.matched',
  SYNC_BLOCKED_MISSING_MAPPING: 'sync.blocked.missing.mapping',

  // Sale events
  SALE_IMPORTED: 'sale.imported',
  SALE_EXPANDED: 'sale.expanded',
  SALE_INVENTORY_DEDUCTED: 'sale.inventory.deducted',

  // Forecast events
  FORECAST_GENERATED: 'forecast.generated',
  FORECAST_ALERT: 'forecast.alert',
  FORECAST_RESOLVED: 'forecast.resolved',

  // Notification events
  NOTIFICATION_GENERATED: 'notification.generated',
  NOTIFICATION_RESOLVED: 'notification.resolved',
  NOTIFICATION_CREATED: 'notification:created',

  // Product events
  PRODUCT_CREATED: 'product.created',
  PRODUCT_UPDATED: 'product.updated',
  PRODUCT_DELETED: 'product.deleted',
  PRODUCT_RECIPE_ATTACHED: 'product.recipe_attached',
  PRODUCT_RECIPE_MODIFIED: 'product.recipe_modified',

  // Purchase Order events
  PURCHASE_ORDER_CREATED: 'purchase.order.created',
  PURCHASE_ORDER_UPDATED: 'purchase.order.updated',
  PURCHASE_ORDER_SUBMITTED: 'purchase.order.submitted',
  PURCHASE_ORDER_APPROVED: 'purchase.order.approved',
  PURCHASE_ORDER_REJECTED: 'purchase.order.rejected',
  PURCHASE_ORDER_CANCELLED: 'purchase.order.cancelled',
  PURCHASE_ORDER_CLOSED: 'purchase.order.closed',

  // Goods Reception events
  GOODS_RECEIVED: 'goods.received',
  GOODS_PARTIALLY_RECEIVED: 'goods.partially.received',
  GOODS_REJECTED: 'goods.rejected',
  GOODS_DAMAGED: 'goods.damaged',

  // Batch events
  BATCH_CREATED: 'batch.created',
  BATCH_TRANSFERRED: 'batch.transferred',
  BATCH_CONSUMED: 'batch.consumed',
  BATCH_SPLIT: 'batch.split',
  BATCH_MERGED: 'batch.merged',
  BATCH_ADJUSTED: 'batch.adjusted',
  BATCH_EXPIRED: 'batch.expired',
  BATCH_DISCARDED: 'batch.discarded',

  // Inventory Count events
  INVENTORY_COUNT_CREATED: 'inventory.count.created',
  INVENTORY_COUNT_STARTED: 'inventory.count.started',
  INVENTORY_COUNT_COMPLETED: 'inventory.count.completed',
  INVENTORY_COUNT_APPROVED: 'inventory.count.approved',
  INVENTORY_COUNT_CANCELLED: 'inventory.count.cancelled',

  // Price events
  PRICE_CHANGED: 'price.changed',
  PRICE_TREND_ALERT: 'price.trend.alert',

  // Purchase events
  PURCHASE_CREATED: 'purchase.created',
  PURCHASE_RECEIVED: 'purchase.received',
  PURCHASE_CANCELLED: 'purchase.cancelled',
  PURCHASE_RECOMMENDATION_GENERATED: 'purchase.recommendation.generated',

  // Purchase Return events
  PURCHASE_RETURN_CREATED: 'purchase.return.created',
  PURCHASE_RETURN_COMPLETED: 'purchase.return.completed',

  // Data-change SSE events
  DATA_STOCKS_UPDATED: 'data:stocks_updated',
  DATA_LOSS_CREATED: 'data:loss_created',
  DATA_INGREDIENT_UPDATED: 'data:ingredient_updated',
  DATA_RECIPE_UPDATED: 'data:recipe_updated',
  DATA_DEPARTMENT_UPDATED: 'data:department_updated',
  DATA_FORECAST_UPDATED: 'data:forecast_updated',

  // ── Platform Events (Backoffice) ──
  PLATFORM_TENANT_CREATED: 'platform.tenant.created',
  PLATFORM_TENANT_SUSPENDED: 'platform.tenant.suspended',
  PLATFORM_TENANT_REACTIVATED: 'platform.tenant.reactivated',
  PLATFORM_TENANT_DELETED: 'platform.tenant.deleted',
  PLATFORM_TENANT_PLAN_CHANGED: 'platform.tenant.plan_changed',
  PLATFORM_TENANT_TRIAL_RESET: 'platform.tenant.trial_reset',
  PLATFORM_TENANT_PASSWORD_RESET: 'platform.tenant.password_reset',
  PLATFORM_TENANT_IMPERSONATED: 'platform.tenant.impersonated',
  PLATFORM_TENANT_FEATURE_ENABLED: 'platform.tenant.feature_enabled',
  PLATFORM_TENANT_FEATURE_DISABLED: 'platform.tenant.feature_disabled',
  PLATFORM_SUBSCRIPTION_CREATED: 'platform.subscription.created',
  PLATFORM_SUBSCRIPTION_RENEWED: 'platform.subscription.renewed',
  PLATFORM_SUBSCRIPTION_EXTENDED: 'platform.subscription.extended',
  PLATFORM_SUBSCRIPTION_CANCELLED: 'platform.subscription.cancelled',
  PLATFORM_PLAN_CREATED: 'platform.plan.created',
  PLATFORM_PLAN_UPDATED: 'platform.plan.updated',
  PLATFORM_PLAN_DELETED: 'platform.plan.deleted',
  PLATFORM_USER_INVITED: 'platform.user.invited',
  PLATFORM_USER_ROLE_CHANGED: 'platform.user.role_changed',
  PLATFORM_USER_DISABLED: 'platform.user.disabled',
  PLATFORM_FEATURE_FLAG_TOGGLED: 'platform.feature_flag.toggled',
  PLATFORM_SUPPORT_IMPERSONATION: 'platform.support.impersonation',
  PLATFORM_SETTINGS_UPDATED: 'platform.settings.updated',
}

// ── API Response Status ──
export const API_STATUS = {
  SUCCESS: 'success',
  ERROR: 'error',
}

// ── HTTP Status Codes ──
export const HTTP = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
}

// ── Pagination Defaults ──
export const PAGINATION = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  DEFAULT_OFFSET: 0,
}

// ── Date Formats ──
export const DATE_FORMATS = {
  DISPLAY: 'DD/MM/YYYY',
  DISPLAY_SHORT: 'DD/MM',
  DISPLAY_TIME: 'HH:mm',
  DISPLAY_FULL: 'DD/MM/YYYY HH:mm',
  ISO: 'YYYY-MM-DD',
  ISO_FULL: "YYYY-MM-DD'T'HH:mm:ss.SSS'Z'",
}

// ── Storage Keys (localStorage) ──
export const STORAGE_KEYS = {
  TOKEN: 'mepos_token',
  USER: 'mepos_user',
  OFFLINE_USERS: 'mepos_offline_users',
  CACHED_USERS: 'mepos_cached_users',
  OFFLINE_QUEUE: 'mepos_offline_queue',
  CACHED_STOCKS: 'mepos_stocks',
  CACHED_LOSSES: 'mepos_losses',
  CACHED_DEPARTMENTS: 'mepos_departments',
  CACHED_INGREDIENTS: 'mepos_ingredients',
  CACHED_RECIPES: 'mepos_recipes',
}

// ── Default Locale ──
export const DEFAULT_LOCALE = 'fr'
