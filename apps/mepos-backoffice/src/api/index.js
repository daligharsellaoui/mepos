import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'

const client = axios.create({ baseURL: API_BASE })

client.interceptors.request.use(config => {
  const token = localStorage.getItem('mepos_backoffice_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

client.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('mepos_backoffice_token')
      localStorage.removeItem('mepos_backoffice_user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const api = {
  // Auth
  login(email, password) {
    return client.post('/auth/login', { email, password })
  },
  getMe() {
    return client.get('/auth/me')
  },

  // Dashboard
  getDashboard() {
    return client.get('/dashboard')
  },

  // Tenants
  getTenants(params) {
    return client.get('/tenants', { params })
  },
  getTenant(id) {
    return client.get(`/tenants/${id}`)
  },
  createTenant(data) {
    return client.post('/tenants', data)
  },
  updateTenant(id, data) {
    return client.patch(`/tenants/${id}`, data)
  },
  suspendTenant(id, reason) {
    return client.post(`/tenants/${id}/suspend`, { reason })
  },
  reactivateTenant(id) {
    return client.post(`/tenants/${id}/reactivate`)
  },
  deleteTenant(id) {
    return client.delete(`/tenants/${id}`)
  },
  changeTenantPlan(id, plan) {
    return client.post(`/tenants/${id}/change-plan`, { plan })
  },

  // Plans
  getPlans() {
    return client.get('/plans')
  },
  getPlan(id) {
    return client.get(`/plans/${id}`)
  },
  createPlan(data) {
    return client.post('/plans', data)
  },
  updatePlan(id, data) {
    return client.put(`/plans/${id}`, data)
  },
  deletePlan(id) {
    return client.delete(`/plans/${id}`)
  },

  // Subscriptions
  getSubscriptions(params) {
    return client.get('/subscriptions', { params })
  },
  extendSubscription(id, days) {
    return client.post(`/subscriptions/${id}/extend`, { days })
  },

  // Platform Users
  getPlatformUsers() {
    return client.get('/platform-users')
  },
  createPlatformUser(data) {
    return client.post('/platform-users', data)
  },
  updatePlatformUser(id, data) {
    return client.patch(`/platform-users/${id}`, data)
  },
  deletePlatformUser(id) {
    return client.delete(`/platform-users/${id}`)
  },

  // Audit Logs
  getAuditLogs(params) {
    return client.get('/audit-logs', { params })
  },

  // Feature Flags
  getFeatureFlags() {
    return client.get('/feature-flags')
  },
  updateFeatureFlag(key, data) {
    return client.patch(`/feature-flags/${key}`, data)
  },

  // AI Usage
  getAiUsage(params) {
    return client.get('/ai-usage', { params })
  },

  // System Health
  getSystemHealth() {
    return client.get('/system-health')
  },

  // Analytics
  getAnalytics() {
    return client.get('/analytics')
  },

  // Notifications
  getNotifications(params) {
    return client.get('/notifications', { params })
  },
  createNotification(data) {
    return client.post('/notifications', data)
  },
  deleteNotification(id) {
    return client.delete(`/notifications/${id}`)
  },

  // Platform Roles
  getPlatformRoles() {
    return client.get('/platform-roles')
  },

  // Support
  searchSupportTenants(search) {
    return client.get('/support/tenants', { params: { search } })
  },
}
