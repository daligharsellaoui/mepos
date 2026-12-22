// ============================================================
// mePOS Caisse — API Client & Service Layer
// ============================================================
// POS-specific API endpoints wrapping @mepos/api-client.
// All methods return the standardized { status, data, message } format.

import { createApiClient, handleResponse, handleError } from '@mepos/api-client'

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'
const client = createApiClient(API_BASE)

export const posApi = {
  // ── Menu ──
  getCategories: async () => {
    try {
      const res = await client.get('/pos/menu/categories')
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  createCategory: async (data) => {
    try {
      const res = await client.post('/pos/menu/categories', data)
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  getMenuItems: async (categoryId) => {
    try {
      const params = categoryId ? { category_id: categoryId } : {}
      const res = await client.get('/pos/menu/items', { params })
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  getMenuAvailability: async (departmentId) => {
    try {
      const params = departmentId ? { department_id: departmentId } : {}
      const res = await client.get('/pos/menu/availability', { params })
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  createMenuItem: async (data) => {
    try {
      const res = await client.post('/pos/menu/items', data)
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },

  // ── Tables ──
  getTables: async (zone) => {
    try {
      const params = zone ? { zone } : {}
      const res = await client.get('/pos/tables', { params })
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  getZones: async () => {
    try {
      const res = await client.get('/pos/tables/zones')
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  updateTableStatus: async (id, status) => {
    try {
      const res = await client.patch(`/pos/tables/${id}/status`, { status })
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },

  // ── Orders ──
  getOrders: async (status) => {
    try {
      const params = status ? { status } : {}
      const res = await client.get('/pos/orders', { params })
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  getOrder: async (id) => {
    try {
      const res = await client.get(`/pos/orders/${id}`)
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  createOrder: async (data) => {
    try {
      const res = await client.post('/pos/orders', data)
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  updateOrderStatus: async (id, status) => {
    try {
      const res = await client.patch(`/pos/orders/${id}/status`, { status })
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  addOrderItem: async (orderId, data) => {
    try {
      const res = await client.post(`/pos/orders/${orderId}/items`, data)
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  updateOrderItemStatus: async (itemId, status) => {
    try {
      const res = await client.patch(`/pos/orders/items/${itemId}/status`, { status })
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  removeOrderItem: async (itemId) => {
    try {
      const res = await client.delete(`/pos/orders/items/${itemId}`)
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  deleteOrder: async (id) => {
    try {
      const res = await client.delete(`/pos/orders/${id}`)
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },

  // ── Payments ──
  getPayments: async () => {
    try {
      const res = await client.get('/pos/payments')
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  processPayment: async (data) => {
    try {
      const res = await client.post('/pos/payments/process', data)
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  refundPayment: async (paymentId) => {
    try {
      const res = await client.post(`/pos/payments/${paymentId}/refund`)
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  getPendingOrders: async () => {
    try {
      const res = await client.get('/pos/payments/pending-orders')
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  getRegisterSummary: async () => {
    try {
      const res = await client.get('/pos/payments/register-summary')
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },

  // ── Customers ──
  getCustomers: async (search) => {
    try {
      const params = search ? { search } : {}
      const res = await client.get('/pos/customers', { params })
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  getCustomer: async (id) => {
    try {
      const res = await client.get(`/pos/customers/${id}`)
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
  createCustomer: async (data) => {
    try {
      const res = await client.post('/pos/customers', data)
      return handleResponse(res)
    } catch (err) { return handleError(err) }
  },
}

export default posApi
