// ============================================================
// mePOS Platform — Feature Flags
// ============================================================
// Runtime feature toggle system with:
// - Defined flags with defaults and descriptions
// - Flag overrides from query params, localStorage, API
// - Vue composable for reactive consumption
// - Group/category support

const STORAGE_KEY = 'mepos_feature_flags'

// ── Feature Flag Definitions ──
// Each flag: { key, default, description, category, stage, dependsOn }
// stage: 'alpha', 'beta', 'ga', 'deprecated'

export const FLAGS = {
  // Inventory
  BATCH_MANAGEMENT: {
    key: 'batch_management',
    default: true,
    description: 'Batch/FEFO/FIFO inventory management',
    category: 'inventory',
    stage: 'ga',
  },
  PHYSICAL_COUNTS: {
    key: 'physical_counts',
    default: true,
    description: 'Physical inventory count sessions',
    category: 'inventory',
    stage: 'ga',
  },
  PRICE_HISTORY: {
    key: 'price_history',
    default: true,
    description: 'Ingredient price history and analytics',
    category: 'inventory',
    stage: 'ga',
  },
  FORECAST_ENGINE: {
    key: 'forecast_engine',
    default: true,
    description: '7-day moving average forecast and depletion analysis',
    category: 'inventory',
    stage: 'ga',
  },

  // Procurement
  PURCHASE_ORDERS: {
    key: 'purchase_orders',
    default: true,
    description: 'Full purchase order lifecycle',
    category: 'procurement',
    stage: 'ga',
  },
  GOODS_RECEPTION: {
    key: 'goods_reception',
    default: true,
    description: 'Goods reception against purchase orders',
    category: 'procurement',
    stage: 'ga',
  },
  PURCHASE_RETURNS: {
    key: 'purchase_returns',
    default: true,
    description: 'Supplier returns workflow',
    category: 'procurement',
    stage: 'ga',
  },
  AUTO_REORDER: {
    key: 'auto_reorder',
    default: false,
    description: 'Auto-generate purchase orders from forecast (beta)',
    category: 'procurement',
    stage: 'beta',
  },

  // Supplier
  SUPPLIER_SCORING: {
    key: 'supplier_scoring',
    default: true,
    description: 'Supplier performance scoring and analytics',
    category: 'supplier',
    stage: 'ga',
  },
  SUPPLIER_PORTAL: {
    key: 'supplier_portal',
    default: false,
    description: 'Self-service supplier portal',
    category: 'supplier',
    stage: 'alpha',
  },

  // POS & Sync
  POS_PRODUCT_MAPPING: {
    key: 'pos_product_mapping',
    default: true,
    description: 'POS product mapping for sync',
    category: 'sync',
    stage: 'ga',
  },
  AUTO_MAPPING: {
    key: 'auto_mapping',
    default: false,
    description: 'AI-powered auto-mapping of POS products to ingredients',
    category: 'sync',
    stage: 'beta',
  },

  // Notifications
  WEB_PUSH: {
    key: 'web_push',
    default: true,
    description: 'Web Push notification support (PWA)',
    category: 'notifications',
    stage: 'ga',
  },
  SSE_REALTIME: {
    key: 'sse_realtime',
    default: true,
    description: 'SSE real-time data and notification streaming',
    category: 'notifications',
    stage: 'ga',
  },
  DESKTOP_NOTIFICATIONS: {
    key: 'desktop_notifications',
    default: true,
    description: 'Desktop notification popups',
    category: 'notifications',
    stage: 'ga',
  },

  // AI Features
  AI_FORECAST: {
    key: 'ai_forecast',
    default: false,
    description: 'ML-powered forecast (requires AI service)',
    category: 'ai',
    stage: 'alpha',
  },
  AI_RECOMMENDATIONS: {
    key: 'ai_recommendations',
    default: false,
    description: 'AI-driven purchase recommendations',
    category: 'ai',
    stage: 'alpha',
  },

  // Analytics
  ADVANCED_ANALYTICS: {
    key: 'advanced_analytics',
    default: false,
    description: 'Advanced BI dashboards and export',
    category: 'analytics',
    stage: 'beta',
  },
  EXPORT_REPORTS: {
    key: 'export_reports',
    default: true,
    description: 'CSV/PDF export for reports',
    category: 'analytics',
    stage: 'ga',
  },

  // Platform
  DARK_MODE: {
    key: 'dark_mode',
    default: true,
    description: 'Dark mode theme toggle',
    category: 'platform',
    stage: 'ga',
  },
  MULTI_TENANT: {
    key: 'multi_tenant',
    default: true,
    description: 'Multi-tenant support with tenant management',
    category: 'platform',
    stage: 'ga',
  },
  ACTIVITY_JOURNAL: {
    key: 'activity_journal',
    default: true,
    description: 'Activity journal audit trail',
    category: 'platform',
    stage: 'ga',
  },
  CACHE_LAYER: {
    key: 'cache_layer',
    default: false,
    description: 'Server-side Redis caching (requires Redis)',
    category: 'platform',
    stage: 'beta',
  },

  // ── Platform Feature Flags (Backoffice) ──
  PLATFORM_ANALYTICS: {
    key: 'platform_analytics',
    default: true,
    description: 'Platform analytics dashboard with KPIs',
    category: 'platform',
    stage: 'ga',
  },
  SYSTEM_HEALTH: {
    key: 'system_health',
    default: true,
    description: 'System health monitoring dashboard',
    category: 'platform',
    stage: 'ga',
  },
  AUDIT_LOGS: {
    key: 'audit_logs',
    default: true,
    description: 'Global audit log viewer',
    category: 'platform',
    stage: 'ga',
  },
  AI_USAGE_DASHBOARD: {
    key: 'ai_usage_dashboard',
    default: true,
    description: 'AI usage monitoring per tenant',
    category: 'platform',
    stage: 'ga',
  },
  SUPPORT_CENTER: {
    key: 'support_center',
    default: true,
    description: 'Support center with impersonation and session viewer',
    category: 'platform',
    stage: 'ga',
  },
  NOTIFICATION_CENTER: {
    key: 'notification_center',
    default: true,
    description: 'Platform notification center',
    category: 'platform',
    stage: 'ga',
  },
  FEATURE_FLAG_MANAGEMENT: {
    key: 'feature_flag_management',
    default: true,
    description: 'Feature flag management interface',
    category: 'platform',
    stage: 'ga',
  },
  PLATFORM_SETTINGS: {
    key: 'platform_settings',
    default: true,
    description: 'Platform settings management',
    category: 'platform',
    stage: 'ga',
  },
  PRODUCT_MANAGEMENT: {
    key: 'product_management',
    default: true,
    description: 'Platform-wide product management',
    category: 'platform',
    stage: 'ga',
  },
  AGENT_MONITORING: {
    key: 'agent_monitoring',
    default: true,
    description: 'Platform-wide sync agent monitoring',
    category: 'platform',
    stage: 'ga',
  },
}

// ── Runtime State ──
// Overrides loaded from localStorage, query params, or API
let overrides = {}

/**
 * Initialize feature flags from various sources
 * Priority: query params > localStorage > API config > defaults
 */
export function initFlags(options = {}) {
  const storageFlags = loadLocalOverrides()

  if (options.apiFlags) {
    Object.assign(storageFlags, options.apiFlags)
  }

  overrides = storageFlags

  // Apply query param overrides (development only)
  if (typeof window !== 'undefined' && window.location.search) {
    const params = new URLSearchParams(window.location.search)
    for (const [key, value] of params) {
      if (key.startsWith('ff_') || key.startsWith('feature_')) {
        const flagKey = key.replace(/^(ff_|feature_)/, '')
        if (flagKey in FLAGS) {
          overrides[flagKey] = value === 'true' || value === '1'
        }
      }
    }
  }
}

/**
 * Load flag overrides from localStorage
 */
function loadLocalOverrides() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

/**
 * Save flag overrides to localStorage
 */
function saveLocalOverrides() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides))
  } catch { /* unavailable */ }
}

/**
 * Check if a feature flag is enabled
 * @param {string} key - Flag key (e.g., 'batch_management')
 * @returns {boolean}
 */
export function isEnabled(key) {
  // Check runtime override first
  if (key in overrides) return overrides[key]

  // Fall back to default
  const flag = FLAGS[key]
  return flag ? flag.default : false
}

/**
 * Check if multiple flags are all enabled
 */
export function allEnabled(...keys) {
  return keys.every(key => isEnabled(key))
}

/**
 * Check if any of the given flags are enabled
 */
export function anyEnabled(...keys) {
  return keys.some(key => isEnabled(key))
}

/**
 * Enable a feature flag
 */
export function enable(key) {
  overrides[key] = true
  saveLocalOverrides()
  emitChange(key, true)
}

/**
 * Disable a feature flag
 */
export function disable(key) {
  overrides[key] = false
  saveLocalOverrides()
  emitChange(key, false)
}

/**
 * Toggle a feature flag
 */
export function toggle(key) {
  const current = isEnabled(key)
  if (current) disable(key)
  else enable(key)
  return !current
}

/**
 * Reset a flag to its default value
 */
export function reset(key) {
  delete overrides[key]
  saveLocalOverrides()
  const defaultValue = FLAGS[key] ? FLAGS[key].default : false
  emitChange(key, defaultValue)
}

/**
 * Reset all flags to defaults
 */
export function resetAll() {
  overrides = {}
  saveLocalOverrides()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('feature-flags-changed'))
  }
}

/**
 * Get all flags with their current state
 */
export function getAllFlags() {
  const result = {}
  for (const [key, def] of Object.entries(FLAGS)) {
    result[key] = {
      ...def,
      enabled: isEnabled(key),
      overridden: key in overrides,
    }
  }
  return result
}

/**
 * Get flags by category
 */
export function getFlagsByCategory(category) {
  return Object.entries(FLAGS)
    .filter(([, def]) => def.category === category)
    .reduce((acc, [key, def]) => {
      acc[key] = { ...def, enabled: isEnabled(key), overridden: key in overrides }
      return acc
    }, {})
}

/**
 * Get all flag categories
 */
export function getFlagCategories() {
  const categories = new Set()
  Object.values(FLAGS).forEach(f => categories.add(f.category))
  return [...categories]
}

/**
 * Get the stage distribution of flags
 */
export function getStageSummary() {
  const stages = { alpha: 0, beta: 0, ga: 0, deprecated: 0 }
  Object.values(FLAGS).forEach(f => { if (stages[f.stage] !== undefined) stages[f.stage]++ })
  return stages
}

// ── Change Events ──

const listeners = new Map()

function emitChange(key, value) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('feature-flag-changed', { detail: { key, value } }))
  }
  const cbs = listeners.get(key)
  if (cbs) cbs.forEach(cb => cb(value))
}

/**
 * Subscribe to changes on a specific flag
 */
export function onFlagChange(key, callback) {
  if (!listeners.has(key)) listeners.set(key, new Set())
  listeners.get(key).add(callback)
  return () => listeners.get(key)?.delete(callback)
}

// ── Vue Composable ──

/**
 * Vue composable for reactive feature flag access
 * Uses dependency injection — the consumer passes Vue's reactivity functions.
 * This works in both ESM and CommonJS contexts.
 *
 * Usage: import { ref, computed, onMounted, onUnmounted } from 'vue'
 *   const flags = useFeatureFlags({ ref, computed, onMounted, onUnmounted })
 */
export function useFeatureFlags(vue) {
  if (!vue) {
    // Non-reactive fallback
    return {
      flags: { value: getAllFlags() },
      isEnabled, allEnabled, anyEnabled,
      enable, disable, toggle, reset, resetAll,
      getAllFlags, getFlagsByCategory, getFlagCategories, getStageSummary,
      isBatchManagement: { value: isEnabled('batch_management') },
      isDarkMode: { value: isEnabled('dark_mode') },
      isMultiTenant: { value: isEnabled('multi_tenant') },
      isAIEnabled: { value: isEnabled('ai_forecast') || isEnabled('ai_recommendations') },
    }
  }

  const { ref, computed, onMounted, onUnmounted } = vue

  // Create reactive refs for all flags
  const flagStates = ref(getAllFlags())
  let unsubscribeFns = []

  function refresh() {
    flagStates.value = getAllFlags()
  }

  function updateFlag(key) {
    if (flagStates.value[key]) {
      flagStates.value = {
        ...flagStates.value,
        [key]: { ...flagStates.value[key], enabled: isEnabled(key) },
      }
    }
  }

  // Event handlers defined in outer scope so onUnmounted can reference them
  const flagChangedHandler = (e) => updateFlag(e.detail.key)
  const flagsChangedHandler = () => refresh()

  onMounted(() => {
    window.addEventListener('feature-flag-changed', flagChangedHandler)
    window.addEventListener('feature-flags-changed', flagsChangedHandler)

    // Subscribe to all flags
    for (const key of Object.keys(FLAGS)) {
      const unsub = onFlagChange(key, () => updateFlag(key))
      unsubscribeFns.push(unsub)
    }
  })

  onUnmounted(() => {
    window.removeEventListener('feature-flag-changed', flagChangedHandler)
    window.removeEventListener('feature-flags-changed', flagsChangedHandler)
    unsubscribeFns.forEach(fn => fn())
    unsubscribeFns = []
  })

  // Convenience computed refs for commonly-used flags
  const isBatchManagement = computed(() => isEnabled('batch_management'))
  const isPhysicalCounts = computed(() => isEnabled('physical_counts'))
  const isForecastEngine = computed(() => isEnabled('forecast_engine'))
  const isPurchaseOrders = computed(() => isEnabled('purchase_orders'))
  const isDarkMode = computed(() => isEnabled('dark_mode'))
  const isMultiTenant = computed(() => isEnabled('multi_tenant'))
  const isAIEnabled = computed(() => isEnabled('ai_forecast') || isEnabled('ai_recommendations'))

  return {
    // Reactive state
    flags: computed(() => flagStates.value),

    // Check functions
    isEnabled,
    allEnabled,
    anyEnabled,

    // Mutation functions
    enable,
    disable,
    toggle,
    reset,
    resetAll,

    // Query functions
    getAllFlags,
    getFlagsByCategory,
    getFlagCategories,
    getStageSummary,

    // Convenience refs
    isBatchManagement,
    isPhysicalCounts,
    isForecastEngine,
    isPurchaseOrders,
    isDarkMode,
    isMultiTenant,
    isAIEnabled,
  }
}

export default {
  FLAGS,
  initFlags,
  isEnabled,
  allEnabled,
  anyEnabled,
  enable,
  disable,
  toggle,
  reset,
  resetAll,
  getAllFlags,
  getFlagsByCategory,
  getFlagCategories,
  getStageSummary,
  onFlagChange,
  useFeatureFlags,
}
