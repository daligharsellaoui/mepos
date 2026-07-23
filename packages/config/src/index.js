// ============================================================
// mePOS Platform — Environment Configuration
// ============================================================

/**
 * Backend configuration with defaults
 */
export function getBackendConfig() {
  return {
    port: parseInt(process.env.PORT || '5000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    isProduction: process.env.NODE_ENV === 'production',
    isDevelopment: process.env.NODE_ENV !== 'production',

    // Database
    databaseUrl: process.env.DATABASE_URL || '',
    isDemoMode: !process.env.DATABASE_URL,

    // Auth
    jwtSecret: process.env.JWT_SECRET || 'mepos_jwt_dev_secret_change_in_production',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
    apiKey: process.env.API_KEY || 'mepos_sec_key_prod_abc123',

    // CORS
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

    // Web Push (VAPID)
    vapidPublicKey: process.env.VAPID_PUBLIC_KEY || '',
    vapidPrivateKey: process.env.VAPID_PRIVATE_KEY || '',
    vapidSubject: process.env.VAPID_SUBJECT || 'mailto:admin@mepos.app',
  }
}

/**
 * Frontend configuration (Vite env vars)
 */
export function getFrontendConfig() {
  return {
    apiBaseUrl: import.meta.env.VITE_API_URL || '/api/v1',
    isProduction: import.meta.env.PROD,
    isDevelopment: import.meta.env.DEV,
    mode: import.meta.env.MODE,
  }
}

/**
 * Validate that required environment variables are set
 * @returns {string[]} Array of missing variable names
 */
export function validateBackendConfig() {
  const config = getBackendConfig()
  const missing = []

  if (!config.jwtSecret || config.jwtSecret === 'mepos_jwt_dev_secret_change_in_production') {
    missing.push('JWT_SECRET (using insecure default)')
  }

  if (config.isProduction && !config.vapidPublicKey) {
    missing.push('VAPID_PUBLIC_KEY')
  }

  if (config.isProduction && !config.vapidPrivateKey) {
    missing.push('VAPID_PRIVATE_KEY')
  }

  return missing
}

/**
 * Get a display-safe config (no secrets)
 */
export function getPublicConfig() {
  return {
    demoMode: getBackendConfig().isDemoMode,
    frontendUrl: getBackendConfig().frontendUrl,
  }
}

export default {
  getBackendConfig,
  getFrontendConfig,
  validateBackendConfig,
  getPublicConfig,
}
