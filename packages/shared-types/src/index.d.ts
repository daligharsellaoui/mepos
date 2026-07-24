// ============================================================
// mePOS Platform — Shared Type Definitions
// ============================================================

// ── API Response ──
export interface ApiResponse<T = any> {
  status: 'success' | 'error'
  data: T
  message?: string
  total?: number
  offset?: number
  limit?: number
}

// ── Pagination ──
export interface PaginationParams {
  limit?: number
  offset?: number
  sort_by?: string
  sort_order?: 'asc' | 'desc'
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number
  offset: number
  limit: number
}

// ── User ──
export interface SafeUser {
  id: number
  username: string
  role: string
  first_name: string
  last_name: string
  tenantId?: number
}

export interface UserCreateInput {
  username: string
  password: string
  role: string
  first_name?: string
  last_name?: string
  tenantId?: number
}

export interface UserUpdateInput {
  username?: string
  password?: string
  role?: string
  first_name?: string
  last_name?: string
}

// ── Auth ──
export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  user: SafeUser
  token: string
}

// ── JWT Payload ──
export interface JwtPayload {
  id: number
  username: string
  role: string
  tenantId?: number
  iat?: number
  exp?: number
}

// ── Tenant ──
export interface Tenant {
  id: number
  uuid: string
  name: string
  slug: string
  logo?: string
  email?: string
  phone?: string
  address?: string
  country?: string
  timezone: string
  language: string
  currency: string
  status: string
  subscription_plan: string
  trial_ends_at?: string
  max_users: number
  max_agents: number
  created_at: string
  updated_at: string
}

// ── Department ──
export interface Department {
  id: number
  tenant_id: number
  name: string
  stock_type: 'isolated' | 'inherited'
  description?: string
  created_at: string
}

// ── Ingredient ──
export interface Ingredient {
  id: number
  tenant_id: number
  name: string
  unit: string
  purchase_price_per_unit: number
  alert_threshold: number
  purchase_unit?: string
  purchase_unit_price?: number
  conversion_factor?: number
  preferred_supplier_id?: number
  created_at: string
  updated_at: string
}

// ── Inventory Stock ──
export interface InventoryStock {
  id: number
  tenant_id: number
  department_id: number
  ingredient_id: number
  quantity: number
  updated_at: string
  // Joined fields
  ingredient_name?: string
  department_name?: string
  unit?: string
  purchase_price_per_unit?: number
  alert_threshold?: number
  department_stock_type?: string
}

// ── Recipe ──
export interface Recipe {
  id: number
  tenant_id: number
  name: string
  sale_price: number
  is_active: boolean
  created_at: string
  updated_at: string
}

// ── Recipe Ingredient ──
export interface RecipeIngredient {
  id: number
  tenant_id: number
  recipe_id: number
  ingredient_id: number
  quantity_needed: number
  // Joined fields
  ingredient_name?: string
  unit?: string
}

// ── Stock Movement ──
export interface StockMovement {
  id: number
  tenant_id: number
  department_id?: number
  ingredient_id?: number
  quantity: number
  type: string
  reference_id?: string
  created_at: string
  // Joined fields
  ingredient_name?: string
  department_name?: string
  unit?: string
}

// ── Ingredient Loss ──
export interface IngredientLoss {
  id: number
  tenant_id: number
  department_id?: number
  ingredient_id?: number
  quantity: number
  loss_reason: string
  cost_loss: number
  opportunity_loss: number
  reported_by?: number
  created_at: string
  // Joined fields
  ingredient_name?: string
  department_name?: string
  unit?: string
  reported_by_name?: string
}

// ── Transfer Request ──
export interface TransferRequest {
  id: number
  tenant_id: number
  source_department_id?: number
  destination_department_id?: number
  ingredient_id?: number
  quantity: number
  status: 'pending' | 'approved' | 'rejected'
  requested_by?: number
  validated_by?: number
  created_at: string
  updated_at: string
  // Joined fields
  ingredient_name?: string
  source_department_name?: string
  destination_department_name?: string
  unit?: string
  requested_by_name?: string
  validated_by_name?: string
}

// ── Notification ──
export interface Notification {
  id: number
  tenant_id: number
  type: string
  category: string
  priority: string
  title: string
  message?: string
  icon?: string
  color?: string
  entity_type?: string
  entity_id?: number
  created_by?: number
  assigned_to?: number
  read: boolean
  read_at?: string
  archived: boolean
  action_url?: string
  metadata?: Record<string, any>
  dedup_key?: string
  expires_at?: string
  created_at: string
  updated_at: string
  // Per-user read state
  user_read?: boolean
  user_read_at?: string
}

// ── Supplier ──
export interface Supplier {
  id: number
  tenant_id: number
  name: string
  company_name?: string
  reference?: string
  tax_number?: string
  contact_person?: string
  email?: string
  phone?: string
  mobile?: string
  address?: string
  city?: string
  postal_code?: string
  country?: string
  payment_terms?: string
  currency: string
  delivery_delay?: number
  minimum_order_amount?: number
  notes?: string
  status: string
  preferred: boolean
  rating: number
  created_at: string
  updated_at: string
}

// ── Purchase Order ──
export interface PurchaseOrder {
  id: number
  tenant_id: number
  supplier_id?: number
  warehouse_id?: number
  reference_number?: string
  status: string
  order_date: string
  expected_delivery?: string
  currency: string
  notes?: string
  subtotal: number
  discount_total: number
  tax_total: number
  total: number
  created_by?: number
  approved_by?: number
  approved_at?: string
  created_at: string
  updated_at: string
  // Joined fields
  supplier_name?: string
  warehouse_name?: string
  created_by_name?: string
  items?: PurchaseOrderItem[]
}

export interface PurchaseOrderItem {
  id: number
  tenant_id: number
  purchase_order_id: number
  ingredient_id?: number
  line_number: number
  ordered_quantity: number
  received_quantity: number
  rejected_quantity: number
  damaged_quantity: number
  purchase_unit?: string
  inventory_unit?: string
  conversion_ratio: number
  unit_price: number
  discount_percent: number
  discount_amount: number
  tax_rate: number
  tax_amount: number
  line_total: number
  line_notes?: string
  // Joined fields
  ingredient_name?: string
}

// ── Goods Reception ──
export interface GoodsReception {
  id: number
  tenant_id: number
  purchase_order_id?: number
  warehouse_id?: number
  reception_number?: string
  reception_date: string
  notes?: string
  received_by?: number
  created_at: string
  // Joined
  supplier_name?: string
  po_reference?: string
  items?: GoodsReceptionItem[]
}

export interface GoodsReceptionItem {
  id: number
  goods_reception_id: number
  purchase_order_item_id?: number
  ingredient_id?: number
  received_quantity: number
  rejected_quantity: number
  damaged_quantity: number
  unit_price?: number
  batch_number?: string
  expiration_date?: string
  storage_location?: string
  notes?: string
  // Joined
  ingredient_name?: string
}

// ── Batch ──
export interface InventoryBatch {
  id: number
  tenant_id: number
  batch_number: string
  ingredient_id: number
  supplier_id?: number
  purchase_order_id?: number
  goods_reception_id?: number
  warehouse_id?: number
  initial_quantity: number
  remaining_quantity: number
  unit?: string
  unit_price: number
  total_cost: number
  production_date?: string
  expiration_date?: string
  storage_location?: string
  status: string
  notes?: string
  created_at: string
  // Joined
  ingredient_name?: string
  supplier_name?: string
  warehouse_name?: string
}

export interface BatchMovement {
  id: number
  batch_id: number
  ingredient_id: number
  quantity: number
  warehouse_id?: number
  type: string
  reference_type?: string
  reference_id?: number
  unit_price?: number
  notes?: string
  created_at: string
}

// ── Inventory Count ──
export interface InventoryCount {
  id: number
  tenant_id: number
  warehouse_id: number
  count_date: string
  status: string
  created_by?: number
  counted_by?: number
  approved_by?: number
  approved_at?: string
  notes?: string
  created_at: string
  // Joined
  warehouse_name?: string
  created_by_name?: string
  items?: InventoryCountItem[]
}

export interface InventoryCountItem {
  id: number
  count_session_id: number
  ingredient_id: number
  expected_quantity: number
  actual_quantity: number
  difference: number
  reason?: string
  notes?: string
  // Joined
  ingredient_name?: string
  unit?: string
}

// ── Price History ──
export interface IngredientPriceHistory {
  id: number
  tenant_id: number
  ingredient_id: number
  supplier_id?: number
  purchase_order_id?: number
  unit_price: number
  purchase_unit?: string
  conversion_factor: number
  price_per_unit: number
  quantity: number
  currency: string
  price_date: string
  source: string
  notes?: string
}

export interface PriceAnalytics {
  ingredient_id: number
  ingredient_name: string
  current_cost: number
  average_cost: number
  min_cost: number
  max_cost: number
  last_purchase: any
  previous_purchase: any
  price_evolution: any[]
  supplier_comparison: any[]
  purchase_timeline: any[]
}

// ── Activity Journal ──
export interface ActivityJournalEntry {
  id: number
  tenant_id: number
  event_id: string
  event_type: string
  correlation_id?: string
  entity_type?: string
  entity_id?: string
  performed_by_user_id?: number
  performed_by_role?: string
  performed_by_source: string
  occurred_at: string
  severity: string
  title: string
  description?: string
  metadata: Record<string, any>
  ip_address?: string
  user_agent?: string
  session_id?: string
  connector_id?: number
  external_reference?: string
  previous_values?: any
  new_values?: any
  // Joined
  performed_by_name?: string
}

// ── Forecast ──
export interface RecipeForecast {
  recipe_id: number
  recipe_name: string
  sale_price: number
  avg_daily_quantity: number
  avg_daily_revenue: number
  total_7day_quantity: number
  total_7day_revenue: number
}

export interface IngredientForecast {
  ingredient_id: number
  ingredient_name: string
  unit: string
  current_stock: number
  avg_daily_usage: number
  days_until_depletion: number | null
  reorder_quantity: number
  alert_threshold: number
  is_critical: boolean
  department_id: number
  department_name: string
}

export interface ForecastSummary {
  total_recipes_analyzed: number
  total_ingredients_analyzed: number
  critical_ingredients: number
  total_reorder_cost: number
  estimated_daily_revenue: number
}

export interface ForecastData {
  generated_at: string
  days_analyzed: number
  recipes: RecipeForecast[]
  ingredients: IngredientForecast[]
  summary: ForecastSummary
}

// ── Agent ──
export interface Agent {
  id: number
  uuid: string
  tenant_id: number
  name: string
  machine_name?: string
  machine_id?: string
  operating_system?: string
  version?: string
  connector_type: string
  status: string
  config: Record<string, any>
  last_seen_at?: string
  last_sync_at?: string
  last_heartbeat_at?: string
  health_status?: string
  error_message?: string
  created_at: string
}

// ── Tenant Settings ──
export interface TenantSetting {
  id: number
  tenant_id: number
  category: string
  key: string
  value: any
  encrypted: boolean
  created_at: string
}

// ── Product Mapping ──
export interface ProductMapping {
  id: number
  tenant_id: number
  connector_type: string
  external_product_id: string
  external_product_code?: string
  external_product_name?: string
  mepos_product_id?: number
  mapping_status: string
  confidence: number
  created_at: string
  // Joined
  mepos_product_name?: string
}

// ── SSE Events ──
export interface SseNotificationEvent {
  type: 'notification'
  notification: Notification
  unreadCount: number
}

export interface SseDataEvent {
  type: string
  timestamp: string
}

export interface SseConnectedEvent {
  type: 'connected'
  message: string
}

// ── Platform Types (Backoffice) ──

export interface PlatformUser {
  id: number
  email: string
  password_hash?: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  avatar_url?: string
  last_login_at?: string
  created_at: string
  updated_at: string
}

export interface PlatformRole {
  id: number
  name: string
  key: string
  description?: string
  permissions: string[]
  is_system_role: boolean
  created_at: string
}

export interface PlatformJwtPayload {
  id: number
  email: string
  role: string
  iat?: number
  exp?: number
}

export interface PlatformTenant {
  id: number
  uuid: string
  restaurant_name: string
  subdomain: string
  custom_domain?: string
  status: string
  plan: string
  trial_ends_at?: string
  subscription_id?: number
  created_at: string
  expires_at?: string
  owner_id?: number
  owner_name?: string
  database_name?: string
  storage_used_mb: number
  active_users: number
  branches_count: number
  last_login_at?: string
  agent_status?: string
  pos_type?: string
  current_version?: string
}

export interface PlatformPlan {
  id: number
  name: string
  tier: string
  description?: string
  price_monthly: number
  price_yearly: number
  currency: string
  max_users: number
  max_warehouses: number
  max_agents: number
  max_branches: number
  storage_gb: number
  ai_credits: number
  pos_enabled: boolean
  api_access: boolean
  support_level: string
  modules: string[]
  feature_flags: string[]
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface PlatformSubscription {
  id: number
  tenant_id: number
  plan_id: number
  plan_name?: string
  status: string
  start_date: string
  end_date?: string
  trial_ends_at?: string
  auto_renew: boolean
  billing_cycle: string
  price: number
  currency: string
  payment_method?: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface SubscriptionInvoice {
  id: number
  subscription_id: number
  tenant_id: number
  invoice_number: string
  amount: number
  currency: string
  status: string
  due_date: string
  paid_at?: string
  items: any[]
  created_at: string
}

export interface PlatformAnalytics {
  active_tenants: number
  mrr: number
  arr: number
  trial_conversion_rate: number
  active_users_total: number
  storage_used_gb: number
  api_calls_total: number
  ai_usage_total: number
  connected_agents: number
  revenue_by_plan: Record<string, number>
  growth_percent: number
  most_used_modules: string[]
  period: string
}

export interface SystemHealth {
  database: { status: string; latency_ms: number; connections: number }
  api: { status: string; uptime: number; requests_per_minute: number }
  storage: { status: string; used_gb: number; total_gb: number }
  redis: { status: string; latency_ms: number }
  websocket: { status: string; connections: number }
  workers: { status: string; active: number; queued: number }
  queues: { status: string; depth: number }
  notifications: { status: string; sent_today: number }
  cron_jobs: { status: string; last_run: string }
  background_jobs: { status: string; active: number }
  connected_agents: number
  connected_pos: number
  last_updated: string
}

export interface PlatformAuditLogEntry {
  id: number
  event_type: string
  tenant_id?: number
  tenant_name?: string
  entity_type: string
  entity_id?: string
  performed_by_id?: number
  performed_by_name?: string
  performed_by_role?: string
  severity: string
  title: string
  description?: string
  metadata: Record<string, any>
  ip_address?: string
  occurred_at: string
}

export interface PlatformFeatureFlag {
  key: string
  name: string
  description: string
  enabled: boolean
  scope: 'plan' | 'tenant' | 'trial' | 'global'
  applies_to_plans?: string[]
  applies_to_tenants?: number[]
  category: string
  stage: string
  created_at: string
  updated_at: string
}

export interface PlatformAiUsage {
  tenant_id: number
  tenant_name: string
  tokens_used: number
  credits_used: number
  requests_count: number
  avg_latency_ms: number
  cost_estimate: number
  models_used: string[]
  period: string
}

export interface PlatformSupportTicket {
  id: number
  tenant_id: number
  tenant_name?: string
  subject: string
  description: string
  status: string
  priority: string
  assigned_to?: number
  created_by: number
  created_at: string
  updated_at: string
}

export interface PlatformNotification {
  id: number
  type: string
  priority: string
  title: string
  message?: string
  scope: 'global' | 'tenant'
  tenant_id?: number
  created_by: number
  created_at: string
  expires_at?: string
}
export interface PushSubscriptionKeys {
  p256dh: string
  auth: string
}

export interface PushSubscriptionData {
  endpoint: string
  keys: PushSubscriptionKeys
}

// ── Supplier Score ──
export interface SupplierScore {
  overall: number
  delivery_delay: number
  quality: number
  pricing: number
  order_accuracy: number
  communication: number
  total_orders: number
  returns_count: number
  avg_delivery_delay: number
  breakdown: {
    on_time: { count: number; quantity: number; cost: number }
    delayed: { count: number; quantity: number; cost: number }
    returned: { count: number; quantity: number; cost: number }
  }
}

// ── Supplier Ingredient Pricing ──
export interface SupplierIngredient {
  id: number
  supplier_id: number
  ingredient_id: number
  supplier_sku?: string
  unit_price?: number
  purchase_unit?: string
  conversion_factor: number
  minimum_order_quantity: number
  lead_time_days: number
  is_preferred: boolean
  notes?: string
  // Joined
  ingredient_name?: string
  supplier_name?: string
}

// ── Purchase Return ──
export interface PurchaseReturn {
  id: number
  tenant_id: number
  supplier_id?: number
  purchase_order_id?: number
  goods_reception_id?: number
  return_number?: string
  return_date: string
  reason?: string
  status: string
  notes?: string
  created_by?: number
  created_at: string
  // Joined
  supplier_name?: string
  items?: PurchaseReturnItem[]
}

export interface PurchaseReturnItem {
  id: number
  purchase_return_id: number
  purchase_order_item_id?: number
  batch_id?: number
  ingredient_id?: number
  quantity: number
  unit_price: number
  total_amount: number
  reason?: string
  // Joined
  ingredient_name?: string
  batch_number?: string
}
