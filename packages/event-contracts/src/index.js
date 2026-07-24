// ============================================================
// mePOS Platform — Event Contracts
// ============================================================
// Typed event payload builders for the event bus.
// Every event in the system has a defined structure here.

import { EVENTS } from '@mepos/constants'

// ── Event Payload Builders ──

/**
 * Build an ingredient created event payload
 */
export function buildIngredientCreatedEvent(ingredient, tenantId) {
  return {
    eventType: EVENTS.INGREDIENT_CREATED,
    tenantId,
    entityType: 'ingredient',
    entityId: ingredient.id,
    data: ingredient,
    timestamp: new Date().toISOString(),
  }
}

/**
 * Build a stock adjustment event payload
 */
export function buildStockAdjustedEvent(adjustment, tenantId) {
  return {
    eventType: EVENTS.STOCK_ADJUSTED,
    tenantId,
    entityType: 'stock',
    entityId: `${adjustment.department_id}:${adjustment.ingredient_id}`,
    data: adjustment,
    timestamp: new Date().toISOString(),
  }
}

/**
 * Build a loss declared event payload
 */
export function buildLossDeclaredEvent(loss, tenantId) {
  return {
    eventType: EVENTS.LOSS_DECLARED,
    tenantId,
    entityType: 'loss',
    entityId: loss.id,
    data: {
      ...loss,
      financial: {
        cost_loss: loss.cost_loss,
        opportunity_loss: loss.opportunity_loss,
      },
    },
    timestamp: new Date().toISOString(),
  }
}

/**
 * Build a transfer event payload
 */
export function buildTransferEvent(eventType, transfer, userId, tenantId) {
  return {
    eventType,
    tenantId,
    entityType: 'transfer',
    entityId: transfer.id,
    data: transfer,
    performedBy: userId,
    timestamp: new Date().toISOString(),
  }
}

/**
 * Build a user login event payload
 */
export function buildUserLoginEvent(user, tenantId) {
  return {
    eventType: EVENTS.USER_LOGIN,
    tenantId,
    entityType: 'user',
    entityId: user.id,
    data: {
      userId: user.id,
      username: user.username,
      role: user.role,
    },
    timestamp: new Date().toISOString(),
  }
}

/**
 * Build a purchase order event payload
 */
export function buildPurchaseOrderEvent(eventType, po, userId, tenantId) {
  return {
    eventType,
    tenantId,
    entityType: 'purchase_order',
    entityId: po.id,
    data: {
      id: po.id,
      reference: po.reference_number,
      supplier_id: po.supplier_id,
      status: po.status,
      total: po.total,
      items_count: po.items?.length || 0,
    },
    performedBy: userId,
    timestamp: new Date().toISOString(),
  }
}

/**
 * Build a supplier event payload
 */
export function buildSupplierEvent(eventType, supplier, tenantId) {
  return {
    eventType,
    tenantId,
    entityType: 'supplier',
    entityId: supplier.id,
    data: {
      id: supplier.id,
      name: supplier.name,
      status: supplier.status,
    },
    timestamp: new Date().toISOString(),
  }
}

/**
 * Build a batch event payload
 */
export function buildBatchEvent(eventType, batch, tenantId) {
  return {
    eventType,
    tenantId,
    entityType: 'batch',
    entityId: batch.id,
    data: {
      id: batch.id,
      batch_number: batch.batch_number,
      ingredient_id: batch.ingredient_id,
      remaining_quantity: batch.remaining_quantity,
      status: batch.status,
      expiration_date: batch.expiration_date,
    },
    timestamp: new Date().toISOString(),
  }
}

/**
 * Build a data-change SSE event payload
 */
export function buildDataChangeEvent(eventType, tenantId) {
  return {
    type: eventType,
    timestamp: new Date().toISOString(),
    tenantId,
  }
}

/**
 * Build a notification created event payload (for SSE broadcast)
 */
export function buildNotificationCreatedEvent(notification, minRole) {
  return {
    eventType: 'notification:created',
    notification,
    minRole,
    timestamp: new Date().toISOString(),
  }
}

/**
 * Build a forecast generated event payload
 */
export function buildForecastEvent(summary, tenantId) {
  return {
    eventType: EVENTS.FORECAST_GENERATED,
    tenantId,
    entityType: 'forecast',
    data: summary,
    timestamp: new Date().toISOString(),
  }
}

/**
 * Build an inventory count event payload
 */
export function buildInventoryCountEvent(eventType, count, userId, tenantId) {
  return {
    eventType,
    tenantId,
    entityType: 'inventory_count',
    entityId: count.id,
    data: {
      id: count.id,
      warehouse_id: count.warehouse_id,
      status: count.status,
      discrepancies: count.discrepancies,
    },
    performedBy: userId,
    timestamp: new Date().toISOString(),
  }
}

/**
 * Build a generic error event payload
 */
export function buildErrorEvent(error, context, tenantId) {
  return {
    eventType: 'system.error',
    tenantId,
    entityType: 'error',
    data: {
      message: error.message,
      code: error.code,
      context,
    },
    timestamp: new Date().toISOString(),
  }
}

// ── Platform Event Payload Builders (Backoffice) ──

export function buildPlatformTenantEvent(eventType, tenant, performedBy) {
  return {
    eventType,
    tenantId: tenant.id,
    entityType: 'platform_tenant',
    entityId: tenant.id,
    data: {
      id: tenant.id,
      name: tenant.restaurant_name,
      subdomain: tenant.subdomain,
      status: tenant.status,
      plan: tenant.plan,
    },
    performedBy,
    timestamp: new Date().toISOString(),
  }
}

export function buildPlatformSubscriptionEvent(eventType, subscription, performedBy) {
  return {
    eventType,
    tenantId: subscription.tenant_id,
    entityType: 'platform_subscription',
    entityId: subscription.id,
    data: {
      id: subscription.id,
      tenant_id: subscription.tenant_id,
      plan: subscription.plan,
      status: subscription.status,
      start_date: subscription.start_date,
      end_date: subscription.end_date,
    },
    performedBy,
    timestamp: new Date().toISOString(),
  }
}

export function buildPlatformPlanEvent(eventType, plan, performedBy) {
  return {
    eventType,
    entityType: 'platform_plan',
    entityId: plan.id,
    data: {
      id: plan.id,
      name: plan.name,
      tier: plan.tier,
      price: plan.price,
      is_active: plan.is_active,
    },
    performedBy,
    timestamp: new Date().toISOString(),
  }
}

export function buildPlatformUserEvent(eventType, platformUser, performedBy) {
  return {
    eventType,
    entityType: 'platform_user',
    entityId: platformUser.id,
    data: {
      id: platformUser.id,
      email: platformUser.email,
      role: platformUser.role,
      is_active: platformUser.is_active,
    },
    performedBy,
    timestamp: new Date().toISOString(),
  }
}

export function buildPlatformFeatureFlagEvent(eventType, flag, tenantId, performedBy) {
  return {
    eventType,
    tenantId,
    entityType: 'platform_feature_flag',
    entityId: flag.key,
    data: {
      key: flag.key,
      enabled: flag.enabled,
      scope: flag.scope,
    },
    performedBy,
    timestamp: new Date().toISOString(),
  }
}

export function buildPlatformSupportImpersonationEvent(tenantId, supportUserId, targetUserId) {
  return {
    eventType: 'platform.support.impersonation',
    tenantId,
    entityType: 'platform_impersonation',
    data: {
      supportUserId,
      targetUserId,
    },
    timestamp: new Date().toISOString(),
  }
}

export function buildPlatformSettingsEvent(eventType, settings, performedBy) {
  return {
    eventType,
    entityType: 'platform_settings',
    data: settings,
    performedBy,
    timestamp: new Date().toISOString(),
  }
}

// ── Event Type Validation ──

/**
 * Valid event types list
 */
export const VALID_EVENT_TYPES = Object.values(EVENTS)

/**
 * Check if an event type is valid
 */
export function isValidEventType(eventType) {
  return VALID_EVENT_TYPES.includes(eventType)
}

/**
 * Categorize an event by domain
 */
export function getEventDomain(eventType) {
  const domains = {
    ingredient: ['ingredient.created', 'ingredient.updated', 'ingredient.deleted'],
    recipe: ['recipe.created', 'recipe.updated', 'recipe.deleted', 'recipe.cost_changed'],
    stock: ['stock.adjusted', 'stock.low', 'stock.out', 'stock.critical', 'stock.recovered'],
    loss: ['loss.declared', 'loss.large'],
    transfer: ['transfer.requested', 'transfer.approved', 'transfer.rejected', 'transfer.completed'],
    sync: ['sync.started', 'sync.completed', 'sync.failed', 'sync.retry.succeeded', 'sync.duplicate.ticket'],
    agent: ['agent.connected', 'agent.disconnected', 'agent.reconnected', 'agent.heartbeat.missing'],
    user: ['user.login', 'user.logout', 'user.login.failed', 'user.password.changed', 'user.created', 'user.updated', 'user.role_changed', 'user.disabled'],
    tenant: ['tenant.created', 'tenant.updated', 'tenant.settings_changed', 'settings.updated'],
    supplier: ['supplier.created', 'supplier.updated', 'supplier.archived', 'supplier.restored', 'supplier.deleted', 'supplier.preferred.changed', 'supplier.performance.changed'],
    purchase_order: ['purchase.order.created', 'purchase.order.updated', 'purchase.order.submitted', 'purchase.order.approved', 'purchase.order.rejected', 'purchase.order.cancelled', 'purchase.order.closed'],
    goods_reception: ['goods.received', 'goods.partially.received', 'goods.rejected', 'goods.damaged'],
    batch: ['batch.created', 'batch.transferred', 'batch.consumed', 'batch.split', 'batch.merged', 'batch.adjusted', 'batch.expired', 'batch.discarded'],
    inventory_count: ['inventory.count.created', 'inventory.count.started', 'inventory.count.completed', 'inventory.count.approved', 'inventory.count.cancelled'],
    price: ['price.changed', 'price.trend.alert'],
    purchase_return: ['purchase.return.created', 'purchase.return.completed'],
  }

  for (const [domain, events] of Object.entries(domains)) {
    if (events.includes(eventType)) return domain
  }
  return 'other'
}

export default {
  EVENTS,
  buildIngredientCreatedEvent,
  buildStockAdjustedEvent,
  buildLossDeclaredEvent,
  buildTransferEvent,
  buildUserLoginEvent,
  buildPurchaseOrderEvent,
  buildSupplierEvent,
  buildBatchEvent,
  buildDataChangeEvent,
  buildNotificationCreatedEvent,
  buildForecastEvent,
  buildInventoryCountEvent,
  buildErrorEvent,
  isValidEventType,
  getEventDomain,
}
