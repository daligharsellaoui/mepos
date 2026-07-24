declare module '@mepos/constants' {
  export const USER_ROLES: Record<string, string>
  export const VALID_USER_ROLES: string[]
  export const ROLE_HIERARCHY: Record<string, number>
  export function hasMinRole(userRole: string, minRole: string): boolean
  export function getRolesAtOrAbove(minRole: string): string[]

  export const PLATFORM_ROLES: Record<string, string>
  export const VALID_PLATFORM_ROLES: string[]
  export const PLATFORM_ROLE_HIERARCHY: Record<string, number>
  export function hasMinPlatformRole(userRole: string, minRole: string): boolean
  export function getPlatformRolesAtOrAbove(minRole: string): string[]

  export const SUBSCRIPTION_PLANS: Record<string, string>
  export const PLAN_TIERS: Record<string, string>
  export const VALID_PLAN_TIERS: string[]
  export const SUBSCRIPTION_STATUS: Record<string, string>
  export const VALID_SUBSCRIPTION_STATUS: string[]
  export const TENANT_STATUS: Record<string, string>
  export const AGENT_STATUS: Record<string, string>
  export const AGENT_HEALTH: Record<string, string>

  export const EVENTS: Record<string, string>
  export const API_STATUS: Record<string, string>
  export const HTTP: Record<string, number>
  export const PAGINATION: { DEFAULT_LIMIT: number; MAX_LIMIT: number; DEFAULT_OFFSET: number }
  export const DATE_FORMATS: Record<string, string>
  export const STORAGE_KEYS: Record<string, string>
  export const DEFAULT_LOCALE: string
}

declare module '@mepos/permissions' {
  export const PLATFORM_PERMISSIONS: Record<string, Record<string, { minRole: string }>>
  export function canPlatform(user: any, domain: string, action: string): boolean
  export function getPermissionsForPlatformRole(role: string): string[]
  export function getPlatformUserPermissions(user: any): string[]
  export function canAccessPlatformRoute(user: any, routeMeta: any): boolean
  export const PERMISSIONS: Record<string, Record<string, { minRole: string }>>
  export function can(user: any, domain: string, action: string): boolean
  export function canAccessRoute(user: any, routeMeta: any): boolean
}

declare module '@mepos/event-contracts' {
  export function buildPlatformTenantEvent(eventType: string, tenant: any, performedBy?: any): any
  export function buildPlatformSubscriptionEvent(eventType: string, subscription: any, performedBy?: any): any
  export function buildPlatformPlanEvent(eventType: string, plan: any, performedBy?: any): any
  export function buildPlatformUserEvent(eventType: string, platformUser: any, performedBy?: any): any
  export function buildPlatformFeatureFlagEvent(eventType: string, flag: any, tenantId?: number, performedBy?: any): any
  export function buildPlatformSupportImpersonationEvent(tenantId: number, supportUserId: number, targetUserId: number): any
  export function buildPlatformSettingsEvent(eventType: string, settings: any, performedBy?: any): any
  export function buildIngredientCreatedEvent(ingredient: any, tenantId: number): any
  export function buildStockAdjustedEvent(adjustment: any, tenantId: number): any
  export function buildLossDeclaredEvent(loss: any, tenantId: number): any
}

declare module '@mepos/config' {
  export function getBackendConfig(): any
  export function getFrontendConfig(): any
  export function validateBackendConfig(): void
}

declare module '@mepos/validation' {
  export function isNonEmpty(value: string): boolean
  export function isValidEmail(value: string): boolean
  export function isValidPhone(value: string): boolean
}

declare module '@mepos/utils' {
  export function formatDate(date: Date | string, format?: string): string
  export function formatCurrency(amount: number, currency?: string): string
  export function timeAgo(date: Date | string): string
}

declare module '@mepos/logger' {
  export function info(msg: string, meta?: any): void
  export function warn(msg: string, meta?: any): void
  export function error(msg: string, meta?: any): void
  export function debug(msg: string, meta?: any): void
}

declare module '@mepos/shared-types' {
  export interface PlatformTenant { id: number; uuid: string; restaurant_name: string; subdomain: string; custom_domain?: string; status: string; plan: string; trial_ends_at?: string; subscription_id?: number; created_at: string; expires_at?: string; owner_id?: number; owner_name?: string; database_name?: string; storage_used_mb: number; active_users: number; branches_count: number; last_login_at?: string; agent_status?: string; pos_type?: string; current_version?: string }
  export interface PlatformPlan { id: number; name: string; tier: string; description?: string; price_monthly: number; price_yearly: number; currency: string; max_users: number; max_warehouses: number; max_agents: number; max_branches: number; storage_gb: number; ai_credits: number; pos_enabled: boolean; api_access: boolean; support_level: string; modules: string[]; feature_flags: string[]; is_active: boolean; sort_order: number; created_at: string; updated_at: string }
  export interface PlatformSubscription { id: number; tenant_id: number; plan_id: number; plan_name?: string; status: string; start_date: string; end_date?: string; trial_ends_at?: string; auto_renew: boolean; billing_cycle: string; price: number; currency: string; payment_method?: string; notes?: string; created_at: string; updated_at: string }
  export interface PlatformUser { id: number; email: string; password_hash?: string; first_name: string; last_name: string; role: string; is_active: boolean; avatar_url?: string; last_login_at?: string; created_at: string; updated_at: string }
  export interface PlatformAuditLogEntry { id: number; event_type: string; tenant_id?: number; tenant_name?: string; entity_type: string; entity_id?: string; performed_by_id?: number; performed_by_name?: string; performed_by_role?: string; severity: string; title: string; description?: string; metadata: Record<string, any>; ip_address?: string; occurred_at: string }
  export interface PlatformFeatureFlag { key: string; name: string; description: string; enabled: boolean; scope: string; applies_to_plans?: string[]; applies_to_tenants?: number[]; category: string; stage: string; created_at: string; updated_at: string }
  export interface PlatformAiUsage { tenant_id: number; tenant_name: string; tokens_used: number; credits_used: number; requests_count: number; avg_latency_ms: number; cost_estimate: number; models_used: string[]; period: string }
  export interface SystemHealth { database: { status: string; latency_ms: number; connections: number }; api: { status: string; uptime: number; requests_per_minute: number }; storage: { status: string; used_gb: number; total_gb: number }; redis: { status: string; latency_ms: number }; websocket: { status: string; connections: number }; workers: { status: string; active: number; queued: number }; queues: { status: string; depth: number }; notifications: { status: string; sent_today: number }; cron_jobs: { status: string; last_run: string }; background_jobs: { status: string; active: number }; connected_agents: number; connected_pos: number; last_updated: string }
  export interface PlatformNotification { id: number; type: string; priority: string; title: string; message?: string; scope: string; tenant_id?: number; created_by: number; created_at: string; expires_at?: string }
}
