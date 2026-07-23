// ============================================================
// mePOS Platform — Structured Logger
// ============================================================

const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  FATAL: 4,
}

const LEVEL_NAMES = {
  [LOG_LEVELS.DEBUG]: 'DEBUG',
  [LOG_LEVELS.INFO]: 'INFO',
  [LOG_LEVELS.WARN]: 'WARN',
  [LOG_LEVELS.ERROR]: 'ERROR',
  [LOG_LEVELS.FATAL]: 'FATAL',
}

let currentCorrelationId = null

/**
 * Generate a correlation ID
 */
export function generateCorrelationId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9).toUpperCase()
}

/**
 * Set the current correlation ID (for request-scoped logging)
 */
export function setCorrelationId(id) {
  currentCorrelationId = id
}

/**
 * Get the current correlation ID
 */
export function getCorrelationId() {
  return currentCorrelationId
}

/**
 * Create a new correlation ID and set it
 */
export function startCorrelation() {
  const id = generateCorrelationId()
  setCorrelationId(id)
  return id
}

/**
 * Clear the correlation ID
 */
export function clearCorrelation() {
  currentCorrelationId = null
}

/**
 * Format a log entry
 */
function formatLog(level, message, meta = {}) {
  const timestamp = new Date().toISOString()
  const levelName = LEVEL_NAMES[level] || 'UNKNOWN'
  const correlationId = meta.correlationId || currentCorrelationId

  // Remove internal fields from meta display
  const displayMeta = { ...meta }
  delete displayMeta.correlationId

  return {
    timestamp,
    level: levelName,
    correlationId,
    message,
    ...displayMeta,
  }
}

/**
 * Check if logging is enabled for the given level
 */
function shouldLog(level) {
  const envLevel = process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'INFO' : 'DEBUG')
  const minLevel = LOG_LEVELS[envLevel] ?? LOG_LEVELS.DEBUG
  return level >= minLevel
}

/**
 * Logger instance
 */
export const logger = {
  debug(message, meta = {}) {
    if (!shouldLog(LOG_LEVELS.DEBUG)) return
    const entry = formatLog(LOG_LEVELS.DEBUG, message, meta)
    if (process.env.NODE_ENV !== 'production') {
      console.debug(`[${entry.level}] [${entry.timestamp}]${entry.correlationId ? ` [${entry.correlationId}]` : ''} ${entry.message}`, Object.keys(meta).length ? meta : '')
    }
  },

  info(message, meta = {}) {
    if (!shouldLog(LOG_LEVELS.INFO)) return
    const entry = formatLog(LOG_LEVELS.INFO, message, meta)
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[${entry.level}] [${entry.timestamp}]${entry.correlationId ? ` [${entry.correlationId}]` : ''} ${entry.message}`, Object.keys(meta).length ? meta : '')
    }
  },

  warn(message, meta = {}) {
    if (!shouldLog(LOG_LEVELS.WARN)) return
    const entry = formatLog(LOG_LEVELS.WARN, message, meta)
    console.warn(`[${entry.level}] [${entry.timestamp}]${entry.correlationId ? ` [${entry.correlationId}]` : ''} ${entry.message}`, Object.keys(meta).length ? meta : '')
  },

  error(message, meta = {}) {
    if (!shouldLog(LOG_LEVELS.ERROR)) return
    const entry = formatLog(LOG_LEVELS.ERROR, message, meta)
    console.error(`[${entry.level}] [${entry.timestamp}]${entry.correlationId ? ` [${entry.correlationId}]` : ''} ${entry.message}`, Object.keys(meta).length ? meta : '')
  },

  fatal(message, meta = {}) {
    const entry = formatLog(LOG_LEVELS.FATAL, message, meta)
    console.error(`[${entry.level}] [${entry.timestamp}]${entry.correlationId ? ` [${entry.correlationId}]` : ''} ${entry.message}`, Object.keys(meta).length ? meta : '')
  },

  /**
   * Log API request details
   */
  apiRequest(method, path, meta = {}) {
    this.info(`→ ${method} ${path}`, { type: 'api_request', ...meta })
  },

  /**
   * Log API response details with duration
   */
  apiResponse(method, path, statusCode, durationMs, meta = {}) {
    const level = statusCode >= 400 ? 'warn' : 'info'
    this[level](`← ${method} ${path} → ${statusCode} (${durationMs}ms)`, {
      type: 'api_response',
      statusCode,
      durationMs,
      ...meta,
    })
  },

  /**
   * Log a database query
   */
  dbQuery(queryText, durationMs, meta = {}) {
    this.debug(`DB: ${queryText.slice(0, 100)}${queryText.length > 100 ? '...' : ''} (${durationMs}ms)`, {
      type: 'db_query',
      durationMs,
      ...meta,
    })
  },

  /**
   * Log a business event
   */
  event(eventName, meta = {}) {
    this.debug(`EVENT: ${eventName}`, { type: 'event', eventName, ...meta })
  },

  /**
   * Create a child logger with pre-set metadata
   */
  child(defaultMeta) {
    const parent = this
    return {
      debug: (msg, meta) => parent.debug(msg, { ...defaultMeta, ...meta }),
      info: (msg, meta) => parent.info(msg, { ...defaultMeta, ...meta }),
      warn: (msg, meta) => parent.warn(msg, { ...defaultMeta, ...meta }),
      error: (msg, meta) => parent.error(msg, { ...defaultMeta, ...meta }),
      fatal: (msg, meta) => parent.fatal(msg, { ...defaultMeta, ...meta }),
    }
  },
}

export default logger
