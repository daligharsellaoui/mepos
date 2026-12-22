// ============================================================
// mePOS Platform — Shared API Client
// ============================================================

import axios from 'axios'
import { STORAGE_KEYS } from '@mepos/constants'

/**
 * Create the API client with JWT interceptors and error handling
 */
export function createApiClient(baseURL) {
  const client = axios.create({
    baseURL: baseURL || '/api/v1',
    headers: { 'Content-Type': 'application/json' },
  })

  // ── Request Interceptor: Attach JWT ──
  client.interceptors.request.use((config) => {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  // ── Response Interceptor: Handle 401 ──
  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        localStorage.removeItem(STORAGE_KEYS.TOKEN)
        localStorage.removeItem(STORAGE_KEYS.USER)
        // Redirect to login
        const currentPath = window.location.pathname
        if (currentPath !== '/login' && currentPath !== '/') {
          window.location.href = '/login'
        }
      }
      return Promise.reject(error)
    }
  )

  return client
}

/**
 * Standardized API response handler
 */
export function handleResponse(response) {
  return {
    status: response.data?.status || 'success',
    data: response.data?.data || response.data,
    total: response.data?.total,
    message: response.data?.message,
  }
}

/**
 * Standardized error handler
 */
export function handleError(error) {
  const message = error.response?.data?.message || error.message || 'Erreur de communication'
  return {
    status: 'error',
    message,
    statusCode: error.response?.status || 500,
  }
}

/**
 * Build pagination params for API requests
 */
export function buildPaginationParams({ page, limit, sortBy, sortOrder } = {}) {
  const params = {}
  if (limit) params.limit = limit
  if (page) params.offset = (page - 1) * (limit || 20)
  if (sortBy) params.sort_by = sortBy
  if (sortOrder) params.sort_order = sortOrder
  return params
}

/**
 * Build query string from params object, filtering out empty values
 */
export function buildQueryParams(params) {
  const query = {}
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query[key] = value
    }
  })
  return query
}

/**
 * Create a typed API client with all endpoints
 */
export function createTypedApi(client) {
  const api = client || createApiClient()

  return {
    // ── Auth ──
    login: (username, password) => api.post('/auth/login', { username, password }),
    logout: () => api.post('/auth/logout'),
    getUsers: () => api.get('/auth/users'),
    createUser: (data) => api.post('/auth/users', data),
    updateUser: (id, data) => api.put(`/auth/users/${id}`, data),
    deleteUser: (id) => api.delete(`/auth/users/${id}`),

    // ── Departments ──
    getDepartments: () => api.get('/departments'),
    createDepartment: (data) => api.post('/departments', data),
    updateDepartment: (id, data) => api.put(`/departments/${id}`, data),
    deleteDepartment: (id, params) => api.delete(`/departments/${id}`, { params }),

    // ── Ingredients ──
    getIngredients: () => api.get('/ingredients'),
    createIngredient: (data) => api.post('/ingredients', data),
    updateIngredient: (id, data) => api.put(`/ingredients/${id}`, data),
    deleteIngredient: (id) => api.delete(`/ingredients/${id}`),

    // ── Recipes ──
    getRecipes: (params) => api.get('/recipes', { params }),
    createRecipe: (data) => api.post('/recipes', data),
    updateRecipe: (id, data) => api.put(`/recipes/${id}`, data),
    deleteRecipe: (id) => api.delete(`/recipes/${id}`),
    saveRecipeIngredients: (recipeId, ingredients) =>
      api.post(`/recipes/${recipeId}/ingredients`, { ingredients }),
    getRecipeIngredients: (id) => api.get(`/recipes/${id}/ingredients`),

    // ── Stocks ──
    getStocks: () => api.get('/stocks'),
    getMovements: (params) => api.get('/movements', { params }),
    adjustStock: (data) => api.post('/inventory/adjust', data),

    // ── Losses ──
    getLosses: () => api.get('/losses'),
    createLoss: (data) => api.post('/losses', data),

    // ── Sales ──
    getSalesStats: (params) => api.get('/sales/stats', { params }),
    getSalesHistory: () => api.get('/sales/history'),
    getPendingSalesQueue: (params) => api.get('/sales/pending-queue', { params }),
    replayPendingSales: (data) => api.post('/sales/replay-pending', data),
    importSalesFile: (formData) => api.post('/sales/import-file', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

    // ── Transfers ──
    getTransfers: () => api.get('/transfers'),
    transferStock: (data) => api.post('/transfers', data),
    getTransferRequests: () => api.get('/transfers/requests'),
    createTransferRequest: (data) => api.post('/transfers/requests', data),
    approveTransferRequest: (id, validatedBy) =>
      api.post(`/transfers/requests/${id}/validate`, { validated_by: validatedBy }),
    rejectTransferRequest: (id, validatedBy) =>
      api.post(`/transfers/requests/${id}/reject`, { validated_by: validatedBy }),
    dispatchTransferRequest: (id) => api.post(`/transfers/requests/${id}/dispatch`),
    receiveTransferRequest: (id, data) => api.post(`/transfers/requests/${id}/receive`, data),
    getParLevels: (params) => api.get('/transfers/par-levels', { params }),
    setParLevel: (data) => api.post('/transfers/par-levels', data),
    getReplenishmentSuggestions: (params) => api.get('/transfers/replenishment-suggestions', { params }),
    generateReplenishmentRequests: (data) => api.post('/transfers/replenishment-generate', data),

    // ── Forecast ──
    getForecast: () => api.get('/forecast'),

    // ── Analytics & Margins ──
    getVarianceReport: (params) => api.get('/analytics/variance', { params }),
    getRecipeMargins: (params) => api.get('/analytics/margins', { params }),
    getPosAnomalies: () => api.get('/analytics/pos-anomalies'),

    // ── Suppliers ──
    getSuppliers: (params) => api.get('/suppliers', { params }),
    getSupplier: (id) => api.get(`/suppliers/${id}`),
    createSupplier: (data) => api.post('/suppliers', data),
    updateSupplier: (id, data) => api.put(`/suppliers/${id}`, data),
    archiveSupplier: (id) => api.post(`/suppliers/${id}/archive`),
    restoreSupplier: (id) => api.post(`/suppliers/${id}/restore`),
    deleteSupplier: (id) => api.delete(`/suppliers/${id}`),
    getSupplierIngredients: (id) => api.get(`/suppliers/${id}/ingredients`),
    getSupplierScore: (id) => api.get(`/suppliers/${id}/score`),

    // ── Purchase Orders ──
    getPurchaseOrders: (params) => api.get('/purchases', { params }),
    getPurchaseOrder: (id) => api.get(`/purchases/${id}`),
    createPurchaseOrder: (data) => api.post('/purchases', data),
    updatePurchaseOrder: (id, data) => api.put(`/purchases/${id}`, data),
    submitPurchaseOrder: (id) => api.post(`/purchases/${id}/submit`),
    approvePurchaseOrder: (id) => api.post(`/purchases/${id}/approve`),
    rejectPurchaseOrder: (id) => api.post(`/purchases/${id}/reject`),
    cancelPurchaseOrder: (id) => api.post(`/purchases/${id}/cancel`),
    closePurchaseOrder: (id) => api.post(`/purchases/${id}/close`),
    deletePurchaseOrder: (id) => api.delete(`/purchases/${id}`),

    // ── Receptions ──
    getReceptions: (params) => api.get('/receptions', { params }),
    getReception: (id) => api.get(`/receptions/${id}`),
    createReception: (data) => api.post('/receptions', data),

    // ── Batches ──
    getBatches: (params) => api.get('/batches', { params }),
    getBatch: (id) => api.get(`/batches/${id}`),
    getBatchMovements: (id) => api.get(`/batches/${id}/movements`),
    getExpiringBatches: () => api.get('/batches/expiring'),
    consumeBatch: (id, quantity) => api.post(`/batches/${id}/consume`, { quantity }),
    transferBatch: (id, data) => api.post(`/batches/${id}/transfer`, data),
    splitBatch: (id, quantity) => api.post(`/batches/${id}/split`, { quantity }),
    adjustBatch: (id, data) => api.post(`/batches/${id}/adjust`, data),
    discardBatch: (id, reason) => api.post(`/batches/${id}/discard`, { reason }),
    expireBatches: () => api.post('/batches/expire-now'),

    // ── Inventory Counts ──
    getInventoryCounts: (params) => api.get('/inventory-counts', { params }),
    getInventoryCount: (id) => api.get(`/inventory-counts/${id}`),
    getCountDiscrepancies: (id) => api.get(`/inventory-counts/${id}/discrepancies`),
    createInventoryCount: (data) => api.post('/inventory-counts', data),
    updateCountItem: (itemId, data) => api.put(`/inventory-counts/items/${itemId}`, data),
    startInventoryCount: (id) => api.post(`/inventory-counts/${id}/start`),
    completeInventoryCount: (id) => api.post(`/inventory-counts/${id}/complete`),
    approveInventoryCount: (id) => api.post(`/inventory-counts/${id}/approve`),
    cancelInventoryCount: (id) => api.post(`/inventory-counts/${id}/cancel`),

    // ── Price History ──
    getPriceHistory: (ingredientId, params) =>
      api.get(`/price-history/ingredients/${ingredientId}/history`, { params }),
    getPriceAnalytics: (ingredientId) =>
      api.get(`/price-history/ingredients/${ingredientId}/analytics`),
    recordPrice: (ingredientId, data) =>
      api.post(`/price-history/ingredients/${ingredientId}/record`, data),
    getSupplierPriceComparison: (supplierId) =>
      api.get(`/price-history/suppliers/${supplierId}/comparison`),
    getSupplierIngredientsPH: (supplierId) =>
      api.get(`/price-history/suppliers/${supplierId}/ingredients`),
    linkSupplierIngredient: (data) => api.post('/price-history/supplier-ingredients', data),
    unlinkSupplierIngredient: (data) => api.delete('/price-history/supplier-ingredients', { data }),

    // ── Notifications ──
    getNotifications: (params) => api.get('/notifications', { params }),
    getUnreadCount: () => api.get('/notifications/unread-count'),
    markAsRead: (id) => api.put(`/notifications/${id}/read`),
    markAllAsRead: () => api.put('/notifications/read-all'),
    archiveNotification: (id) => api.put(`/notifications/${id}/archive`),
    deleteNotification: (id) => api.delete(`/notifications/${id}`),
    getNotificationPreferences: () => api.get('/notifications/preferences'),
    setNotificationPreference: (category, data) =>
      api.put(`/notifications/preferences/${category}`, data),

    // ── Push ──
    getVapidPublicKey: () => api.get('/push/vapid-public-key'),
    pushSubscribe: (sub) => api.post('/push/subscribe', sub),
    pushUnsubscribe: (endpoint) => api.delete('/push/unsubscribe', { data: { endpoint } }),

    // ── Agents ──
    getAgents: () => api.get('/agents'),
    getAgent: (id) => api.get(`/agents/${id}`),
    createAgent: (data) => api.post('/agents', data),
    updateAgent: (id, data) => api.put(`/agents/${id}`, data),
    deleteAgent: (id) => api.delete(`/agents/${id}`),
    enableAgent: (id) => api.post(`/agents/${id}/enable`),
    disableAgent: (id) => api.post(`/agents/${id}/disable`),
    rotateAgentSecret: (id) => api.post(`/agents/${id}/rotate-secret`),
    getAgentHeartbeats: (id, limit) =>
      api.get(`/agents/${id}/heartbeats`, { params: { limit } }),
    getAgentSyncStatus: (id) => api.get(`/agents/${id}/sync-status`),
    updateAgentConfig: (id, config) => api.put(`/agents/${id}/config`, config),

    // ── Tenant Settings ──
    getSettings: () => api.get('/settings'),
    getSettingsByCategory: (category) => api.get(`/settings/${category}`),
    getSetting: (category, key) => api.get(`/settings/${category}/${key}`),
    updateSettings: (category, settings, encryptKeys) =>
      api.put(`/settings/${category}`, { settings, encrypt_keys: encryptKeys }),
    updateSetting: (category, key, value, encrypt) =>
      api.put(`/settings/${category}/${key}`, { value, encrypt }),
    deleteSetting: (category, key) => api.delete(`/settings/${category}/${key}`),

    // ── Tenants ──
    getTenants: () => api.get('/tenants'),
    getTenant: (id) => api.get(`/tenants/${id}`),
    getTenantStats: (id) => api.get(`/tenants/${id}/stats`),
    createTenant: (data) => api.post('/tenants', data),
    updateTenant: (id, data) => api.put(`/tenants/${id}`, data),
    deleteTenant: (id) => api.delete(`/tenants/${id}`),
    suspendTenant: (id) => api.post(`/tenants/${id}/suspend`),
    activateTenant: (id) => api.post(`/tenants/${id}/activate`),

    // ── Activity Journal ──
    getJournalEntries: (params) => api.get('/journal', { params }),
    getJournalEntry: (id) => api.get(`/journal/${id}`),
    getJournalEventTypes: () => api.get('/journal/event-types'),
    getSaleExpansion: (ticketId) => api.get(`/journal/sale/${ticketId}/expansion`),
    exportJournal: (params) => api.get('/journal/export', { params, responseType: 'blob' }),

    // ── Import ──
    downloadCsvTemplate: () => api.get('/import/products/csv-template', { responseType: 'blob' }),
    validateCsv: (file) => {
      const fd = new FormData()
      fd.append('file', file)
      return api.post('/import/products/validate', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    executeImport: (data) => api.post('/import/products/execute', data),

    // ── Mappings ──
    getMappings: (params) => api.get('/mappings', { params }),
    getMapping: (id) => api.get(`/mappings/${id}`),
    createMapping: (data) => api.post('/mappings', data),
    updateMapping: (id, data) => api.put(`/mappings/${id}`, data),
    deleteMapping: (id) => api.delete(`/mappings/${id}`),
    bulkMapMappings: (data) => api.post('/mappings/bulk', data),
    autoMatchMappings: (data) => api.post('/mappings/auto-match', data),
    getUnmappedProducts: (params) => api.get('/mappings/unmapped', { params }),
    getMappingStats: () => api.get('/mappings/stats'),
    validateMappings: () => api.get('/mappings/validate'),
    importPosProducts: (data) => api.post('/mappings/import-pos', data),
  }
}

export default {
  createApiClient,
  handleResponse,
  handleError,
  buildPaginationParams,
  buildQueryParams,
  createTypedApi,
}
