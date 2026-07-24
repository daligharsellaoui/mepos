import { defineStore } from 'pinia'
import { api } from '../api'
import { createNotificationStore } from '@mepos/notifications'

/**
 * Notification store wrapping @mepos/notifications createNotificationStore.
 * Reuses the Stock API client for all notification API calls.
 */
export const useNotificationStore = defineStore('notifications', () => {
  // Build a minimal API client subset that createNotificationStore expects
  const notifApi = {
    getNotifications: (params) => api.getNotifications(params),
    getUnreadCount: () => api.getUnreadCount(),
    markAsRead: (id) => api.markAsRead(id),
    markAllAsRead: () => api.markAllAsRead(),
    archiveNotification: (id) => api.archiveNotification(id),
    deleteNotification: (id) => api.deleteNotification(id),
    getVapidPublicKey: () => api.getVapidPublicKey(),
    pushSubscribe: (sub) => api.pushSubscribe(sub),
    pushUnsubscribe: (endpoint) => api.pushUnsubscribe(endpoint),
  }

  const store = createNotificationStore(notifApi)

  return {
    items: store.items,
    unreadCount: store.unreadCount,
    isLoading: store.isLoading,
    hasMore: store.hasMore,
    total: store.total,
    filters: store.filters,
    unreadNotifications: store.unreadNotifications,
    sortedByPriority: store.sortedByPriority,
    fetchNotifications: store.fetchNotifications,
    fetchUnreadCount: store.fetchUnreadCount,
    markAsRead: store.markAsRead,
    markAllAsRead: store.markAllAsRead,
    archiveNotification: store.archiveNotification,
    deleteNotification: store.deleteNotification,
    setFilters: store.setFilters,
    connectSSE: store.connectSSE,
    disconnectSSE: store.disconnectSSE,
    setToastCallback: store.setToastCallback,
    requestDesktopPermission: store.requestDesktopPermission,
    registerServiceWorker: store.registerServiceWorker,
    registerPush: store.registerPush,
    unregisterPush: store.unregisterPush,
  }
})
