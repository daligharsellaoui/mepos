// ============================================================
// mePOS Platform — Shared Utilities
// ============================================================

// ── Date Helpers (French locale) ──

/**
 * Format a date for display (French locale)
 */
export function formatDate(date, options = {}) {
  if (!date) return ''
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...options,
  })
}

/**
 * Format a time for display
 */
export function formatTime(date) {
  if (!date) return ''
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Format a date with time
 */
export function formatDateTime(date) {
  if (!date) return ''
  return `${formatDate(date)} ${formatTime(date)}`
}

/**
 * Get relative time string (e.g., "il y a 5 minutes")
 */
export function timeAgo(date) {
  if (!date) return ''
  const now = new Date()
  const d = new Date(date)
  const diffMs = now.getTime() - d.getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffSec < 60) return 'à l\'instant'
  if (diffMin < 60) return `il y a ${diffMin} min`
  if (diffHour < 24) return `il y a ${diffHour}h`
  if (diffDay < 7) return `il y a ${diffDay} jour${diffDay > 1 ? 's' : ''}`
  return formatDate(date)
}

/**
 * Get ISO date string (YYYY-MM-DD)
 */
export function toISODate(date) {
  if (!date) return ''
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  return d.toISOString().split('T')[0]
}

/**
 * Check if a date is today
 */
export function isToday(date) {
  if (!date) return false
  const d = new Date(date)
  const now = new Date()
  return d.toDateString() === now.toDateString()
}

/**
 * Add days to a date
 */
export function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

/**
 * Get the start of today
 */
export function startOfDay(date = new Date()) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

/**
 * Get the end of today
 */
export function endOfDay(date = new Date()) {
  const d = new Date(date)
  d.setHours(23, 59, 59, 999)
  return d
}

/**
 * Get date range for "last X days"
 */
export function getLastDays(days) {
  const end = new Date()
  const start = addDays(end, -days)
  return { start, end }
}

// ── Currency Helpers ──

/**
 * Format a number as currency (TND by default)
 */
export function formatCurrency(amount, currency = 'TND', decimals = 3) {
  if (amount === null || amount === undefined) return `0,000 ${currency}`
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  if (isNaN(num)) return `0,000 ${currency}`
  return `${num.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} ${currency}`
}

/**
 * Format a number for display
 */
export function formatNumber(num, decimals = 2) {
  if (num === null || num === undefined) return '0'
  const n = typeof num === 'string' ? parseFloat(num) : num
  if (isNaN(n)) return '0'
  return n.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/**
 * Parse a number safely
 */
export function parseNumber(value) {
  if (value === null || value === undefined) return 0
  if (typeof value === 'number') return value
  const parsed = parseFloat(value)
  return isNaN(parsed) ? 0 : parsed
}

/**
 * Calculate percentage
 */
export function calcPercentage(value, total) {
  if (!total || total === 0) return 0
  return (parseNumber(value) / parseNumber(total)) * 100
}

/**
 * Clamp a value between min and max
 */
export function clamp(value, min, max) {
  return Math.min(Math.max(parseNumber(value), min), max)
}

// ── Array Helpers ──

/**
 * Group an array by a key function
 */
export function groupBy(array, keyFn) {
  return array.reduce((acc, item) => {
    const key = keyFn(item)
    if (!acc[key]) acc[key] = []
    acc[key].push(item)
    return acc
  }, {})
}

/**
 * Sort an array by a key (ascending)
 */
export function sortBy(array, keyFn) {
  return [...array].sort((a, b) => {
    const aVal = keyFn(a)
    const bVal = keyFn(b)
    if (aVal < bVal) return -1
    if (aVal > bVal) return 1
    return 0
  })
}

/**
 * Sort an array by a key (descending)
 */
export function sortByDesc(array, keyFn) {
  return [...array].sort((a, b) => {
    const aVal = keyFn(a)
    const bVal = keyFn(b)
    if (aVal > bVal) return -1
    if (aVal < bVal) return 1
    return 0
  })
}

/**
 * Unique array by a key function
 */
export function uniqueBy(array, keyFn) {
  const seen = new Set()
  return array.filter(item => {
    const key = keyFn(item)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * Chunk an array into smaller arrays
 */
export function chunk(array, size) {
  const chunks = []
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size))
  }
  return chunks
}

/**
 * Paginate an array
 */
export function paginate(array, page = 1, perPage = 20) {
  const start = (page - 1) * perPage
  return {
    data: array.slice(start, start + perPage),
    total: array.length,
    page,
    perPage,
    totalPages: Math.ceil(array.length / perPage),
  }
}

// ── String Helpers ──

/**
 * Capitalize the first letter of a string
 */
export function capitalize(str) {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 * Truncate a string to a max length
 */
export function truncate(str, maxLength = 50) {
  if (!str || str.length <= maxLength) return str
  return str.slice(0, maxLength) + '...'
}

/**
 * Slugify a string
 */
export function slugify(str) {
  if (!str) return ''
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// ── Object Helpers ──

/**
 * Pick specific keys from an object
 */
export function pick(obj, keys) {
  return keys.reduce((acc, key) => {
    if (key in obj) acc[key] = obj[key]
    return acc
  }, {})
}

/**
 * Omit specific keys from an object
 */
export function omit(obj, keys) {
  const result = { ...obj }
  keys.forEach(key => delete result[key])
  return result
}

/**
 * Deep clone an object
 */
export function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj
  return JSON.parse(JSON.stringify(obj))
}

/**
 * Check if an object is empty
 */
export function isEmpty(obj) {
  if (obj === null || obj === undefined) return true
  if (Array.isArray(obj)) return obj.length === 0
  if (typeof obj === 'object') return Object.keys(obj).length === 0
  return false
}

// ── Color Helpers ──

/**
 * Get a status color based on stock level
 */
export function getStatusColor(quantity, threshold) {
  const qty = parseNumber(quantity)
  const thresh = parseNumber(threshold)
  if (qty <= 0) return 'danger'
  if (qty <= thresh * 0.5) return 'danger'
  if (qty <= thresh) return 'warn'
  return 'success'
}

/**
 * Map notification type to CSS color variable
 */
export function getNotificationColor(type) {
  const colors = {
    critical: 'var(--coral)',
    error: 'var(--coral)',
    warning: 'var(--amber)',
    success: 'var(--emerald)',
    information: 'var(--blue)',
    info: 'var(--blue)',
  }
  return colors[type] || 'var(--text-secondary)'
}

// ── Debounce ──

/**
 * Create a debounced function
 */
export function debounce(fn, delay = 300) {
  let timer
  return function (...args) {
    clearTimeout(timer)
    timer = setTimeout(() => fn.apply(this, args), delay)
  }
}

/**
 * Create a throttled function
 */
export function throttle(fn, limit = 300) {
  let inThrottle = false
  return function (...args) {
    if (!inThrottle) {
      fn.apply(this, args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

// ── Misc ──

/**
 * Generate a unique ID
 */
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9)
}

/**
 * Get a random color from a predefined palette for avatars/charts
 */
const PALETTE = [
  '#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6',
  '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#06b6d4',
]

export function getPaletteColor(index) {
  return PALETTE[index % PALETTE.length]
}

/**
 * Format a French phone number
 */
export function formatPhone(phone) {
  if (!phone) return ''
  // For Tunisian numbers: +216 XX XXX XXX
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.length === 12 && cleaned.startsWith('216')) {
    return `+216 ${cleaned.slice(3, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`
  }
  if (cleaned.length === 8) {
    return `${cleaned.slice(0, 2)} ${cleaned.slice(2, 4)} ${cleaned.slice(4, 6)} ${cleaned.slice(6)}`
  }
  return phone
}

/**
 * Convert a role string to a human-readable French label
 */
export function getRoleLabel(role) {
  const labels = {
    admin: 'Administrateur',
    manager: 'Gérant',
    cook: 'Cuisinier',
    platform_admin: 'Super Admin',
  }
  return labels[role] || role
}

/**
 * Convert a status to a French label
 */
export function getStatusLabel(status) {
  const labels = {
    active: 'Actif',
    inactive: 'Inactif',
    draft: 'Brouillon',
    pending_approval: 'En attente',
    approved: 'Approuvé',
    rejected: 'Rejeté',
    ordered: 'Commandé',
    partially_received: 'Partiellement reçu',
    received: 'Reçu',
    cancelled: 'Annulé',
    closed: 'Clôturé',
    pending: 'En attente',
    completed: 'Terminé',
    in_progress: 'En cours',
    archived: 'Archivé',
    deleted: 'Supprimé',
  }
  return labels[status] || status
}
