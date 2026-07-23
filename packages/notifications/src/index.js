// ============================================================
// mePOS Platform — Notification System
// ============================================================
// Shared notification store, SSE connection, Web Push registration.

import { ref, computed } from 'vue'
import { createNotificationSse, buildSseUrl } from '@mepos/websocket'

/**
 * Create a notification store (Pinia-compatible composable)
 */
export function createNotificationStore(apiClient) {
  const items = ref([])
  const unreadCount = ref(0)
  const isLoading = ref(false)
  const hasMore = ref(true)
  const total = ref(0)
  const limit = 10
  const offset = ref(0)
  const filters = ref({
    types: [],
    categories: [],
    priorities: [],
    read: undefined,
    search: '',
  })

  let eventSource = null
  let pushSubscription = null
  let toastCallback = null

  // Per-user read detection
  function isUnread(n) {
    if (n.user_read !== undefined) return !n.user_read
    return !n.read
  }

  const unreadNotifications = computed(() => items.value.filter(n => isUnread(n)))

  const sortedByPriority = computed(() => {
    const priorityWeight = { critical: 0, high: 1, medium: 2, low: 3 }
    return [...items.value].sort((a, b) => {
      const pwA = priorityWeight[a.priority] ?? 99
      const pwB = priorityWeight[b.priority] ?? 99
      if (pwA !== pwB) return pwA - pwB
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  })

  function setToastCallback(fn) {
    toastCallback = fn
  }

  async function fetchNotifications(reset = false, startOffset) {
    if (isLoading.value) return
    isLoading.value = true

    try {
      if (reset) {
        offset.value = startOffset !== undefined ? startOffset : 0
        hasMore.value = true
      }

      const params = {
        limit,
        offset: offset.value,
        sort_by: 'created_at',
        sort_order: 'desc',
        archived: false,
      }

      if (filters.value.types.length > 0) params.types = filters.value.types.join(',')
      if (filters.value.categories.length > 0) params.categories = filters.value.categories.join(',')
      if (filters.value.priorities.length > 0) params.priorities = filters.value.priorities.join(',')
      if (filters.value.read !== undefined) params.read = filters.value.read
      if (filters.value.search) params.search = filters.value.search

      const { data: res } = await apiClient.getNotifications(params)

      if (res.status === 'success') {
        if (reset) {
          items.value = res.data
        } else {
          items.value = [...items.value, ...res.data]
        }
        total.value = res.total
        hasMore.value = offset.value + limit < total.value
        offset.value += limit
      }
    } catch (err) {
      console.error('[Notifications] fetch error:', err)
    } finally {
      isLoading.value = false
    }
  }

  async function fetchUnreadCount() {
    try {
      const { data: res } = await apiClient.getUnreadCount()
      if (res.status === 'success') {
        unreadCount.value = res.data.count
      }
    } catch { /* noop */ }
  }

  async function markAsRead(notifId) {
    try {
      await apiClient.markAsRead(notifId)
      items.value = items.value.map(n =>
        n.id === notifId
          ? { ...n, user_read: true, user_read_at: new Date().toISOString(), read: true, read_at: new Date().toISOString() }
          : n
      )
      unreadCount.value = Math.max(0, unreadCount.value - 1)
    } catch { /* noop */ }
  }

  async function markAllAsRead() {
    try {
      await apiClient.markAllAsRead()
      items.value = items.value.map(n => ({
        ...n,
        user_read: true,
        user_read_at: n.user_read_at || new Date().toISOString(),
        read: true,
        read_at: n.read_at || new Date().toISOString(),
      }))
      unreadCount.value = 0
    } catch { /* noop */ }
  }

  async function archiveNotification(notifId) {
    try {
      await apiClient.archiveNotification(notifId)
      const notif = items.value.find(n => n.id === notifId)
      items.value = items.value.filter(n => n.id !== notifId)
      if (notif && isUnread(notif)) {
        unreadCount.value = Math.max(0, unreadCount.value - 1)
      }
    } catch { /* noop */ }
  }

  async function deleteNotification(notifId) {
    try {
      await apiClient.deleteNotification(notifId)
      const notif = items.value.find(n => n.id === notifId)
      items.value = items.value.filter(n => n.id !== notifId)
      if (notif && isUnread(notif)) {
        unreadCount.value = Math.max(0, unreadCount.value - 1)
      }
    } catch { /* noop */ }
  }

  function setFilters(newFilters) {
    Object.assign(filters.value, newFilters)
    return fetchNotifications(true)
  }

  function requestDesktopPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }

  async function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return
    if (!('Notification' in window) || Notification.permission === 'denied') return
    if (Notification.permission === 'default') {
      const result = await Notification.requestPermission()
      if (result !== 'granted') return
    }

    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
      await navigator.serviceWorker.ready

      const existingSub = await reg.pushManager.getSubscription()
      if (existingSub) {
        pushSubscription = existingSub
        return
      }

      const { data: keyRes } = await apiClient.getVapidPublicKey()
      if (keyRes.status !== 'success') return
      const vapidKey = keyRes.data.publicKey
      if (!vapidKey) return

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      })

      pushSubscription = sub

      await apiClient.pushSubscribe({
        endpoint: sub.endpoint,
        keys: sub.toJSON().keys,
      })
    } catch (err) {
      console.warn('[Push] registration error:', err)
    }
  }

  async function unregisterPush() {
    if (pushSubscription) {
      try {
        await apiClient.pushUnsubscribe(pushSubscription.endpoint)
        await pushSubscription.unsubscribe()
      } catch { /* noop */ }
      pushSubscription = null
    }
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
    const rawData = atob(base64)
    return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)))
  }

  function showDesktopNotification(notif) {
    if ('Notification' in window && Notification.permission === 'granted' && !document.hasFocus()) {
      try {
        new Notification(notif.title || 'Notification', {
          body: notif.message || '',
          icon: '/favicon.ico',
          tag: `notif-${notif.id}`,
        })
      } catch { /* noop */ }
    }
  }

  function playNotificationSound() {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)()
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()
      osc.connect(gain)
      gain.connect(audioCtx.destination)
      osc.frequency.value = 880
      osc.type = 'sine'
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3)
      osc.start(audioCtx.currentTime)
      osc.stop(audioCtx.currentTime + 0.3)
    } catch { /* noop */ }
  }

  function connectSSE(token) {
    const token_str = token || localStorage.getItem('mepos_token')
    if (!token_str) return

    if (eventSource) {
      eventSource.disconnect()
    }

    const connection = createNotificationSse(token_str, {
      onMessage: (data) => {
        if (data.type === 'notification') {
          // Dedup: skip if notification ID already exists
          if (!items.value.some(n => n.id === data.notification.id)) {
            items.value = [data.notification, ...items.value]
          }
          if (data.unreadCount !== undefined) {
            unreadCount.value = data.unreadCount
          }
          showDesktopNotification(data.notification)
          playNotificationSound()

          if (toastCallback) {
            const typeMap = { success: 'success', warning: 'warning', error: 'error', critical: 'critical' }
            toastCallback({
              type: typeMap[data.notification.type] || 'info',
              title: data.notification.title,
              message: data.notification.message,
              duration: 6000,
            })
          }
        }
      },
    })

    connection.connect()
    eventSource = connection
  }

  function disconnectSSE() {
    if (eventSource) {
      eventSource.disconnect()
      eventSource = null
    }
  }

  return {
    items, unreadCount, isLoading, hasMore, total,
    limit, offset, filters,
    unreadNotifications, sortedByPriority,
    fetchNotifications, fetchUnreadCount, markAsRead,
    markAllAsRead, archiveNotification, deleteNotification,
    setFilters, connectSSE, disconnectSSE, setToastCallback,
    requestDesktopPermission, registerServiceWorker, unregisterPush,
    registerPush: registerServiceWorker,
  }
}

export default { createNotificationStore }
