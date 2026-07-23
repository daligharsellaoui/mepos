// ============================================================
// mePOS Platform — Realtime SSE/WebSocket Client
// ============================================================

const DEFAULT_RECONNECT_DELAY = 5000
const MAX_RECONNECT_DELAY = 30000

/**
 * Create an SSE connection manager
 */
export function createSseConnection(url, options = {}) {
  const {
    reconnectDelay = DEFAULT_RECONNECT_DELAY,
    maxReconnectDelay = MAX_RECONNECT_DELAY,
    onMessage,
    onEvent,
    onError,
    onOpen,
  } = options

  let eventSource = null
  let isConnected = false
  let reconnectTimer = null
  let currentDelay = reconnectDelay
  let shouldReconnect = true
  let listeners = {}

  /**
   * Connect to the SSE endpoint
   */
  function connect() {
    if (eventSource) {
      eventSource.close()
    }

    try {
      eventSource = new EventSource(url)

      eventSource.onopen = () => {
        isConnected = true
        currentDelay = reconnectDelay
        if (onOpen) onOpen()
      }

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (onMessage) onMessage(data)
        } catch {
          // Non-JSON messages (heartbeats, etc.)
          if (onMessage) onMessage(event.data)
        }
      }

      eventSource.onerror = () => {
        isConnected = false
        if (onError) onError()
        eventSource.close()
        eventSource = null

        if (shouldReconnect) {
          scheduleReconnect()
        }
      }

      // Register event listeners (for named SSE events)
      if (listeners) {
        Object.entries(listeners).forEach(([eventName, handler]) => {
          eventSource.addEventListener(eventName, (event) => {
            try {
              const data = JSON.parse(event.data)
              handler(data)
            } catch {
              handler(event.data)
            }
          })
        })
      }

    } catch (err) {
      isConnected = false
      if (onError) onError(err)
      if (shouldReconnect) {
        scheduleReconnect()
      }
    }
  }

  /**
   * Schedule a reconnection attempt with exponential backoff
   */
  function scheduleReconnect() {
    if (reconnectTimer) return
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null
      connect()
    }, currentDelay)

    // Exponential backoff with cap
    currentDelay = Math.min(currentDelay * 1.5, maxReconnectDelay)
  }

  /**
   * Register a listener for named SSE events
   */
  function addEventListener(eventName, handler) {
    listeners[eventName] = handler
    if (eventSource) {
      eventSource.addEventListener(eventName, (event) => {
        try {
          const data = JSON.parse(event.data)
          handler(data)
        } catch {
          handler(event.data)
        }
      })
    }
  }

  /**
   * Disconnect and stop reconnecting
   */
  function disconnect() {
    shouldReconnect = false
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
    if (eventSource) {
      eventSource.close()
      eventSource = null
    }
    isConnected = false
  }

  /**
   * Get connection status
   */
  function getStatus() {
    return {
      isConnected,
      readyState: eventSource ? eventSource.readyState : 0, // 0=CONNECTING, 1=OPEN, 2=CLOSED
    }
  }

  return {
    connect,
    disconnect,
    addEventListener,
    getStatus,
  }
}

/**
 * Build the SSE stream URL with auth token
 */
export function buildSseUrl(basePath, token, extraParams = {}) {
  const base = import.meta.env.VITE_API_URL || '/api/v1'
  const baseOrigin = base.replace('/api/v1', '').replace(/\/+$/, '') || ''

  const params = new URLSearchParams({
    token,
    ...extraParams,
  })

  return `${baseOrigin}${basePath}?${params.toString()}`
}

/**
 * Create a notification SSE connection
 */
export function createNotificationSse(token, callbacks = {}) {
  const url = buildSseUrl('/api/v1/notifications/stream', token)

  return createSseConnection(url, {
    onMessage: callbacks.onMessage,
    onError: callbacks.onError,
    onOpen: callbacks.onOpen,
    reconnectDelay: 5000,
  })
}

/**
 * Create a data stream SSE connection
 */
export function createDataStreamSse(token, callbacks = {}) {
  const url = buildSseUrl('/api/v1/data/stream', token)

  const connection = createSseConnection(url, {
    onMessage: callbacks.onMessage,
    onError: callbacks.onError,
    onOpen: callbacks.onOpen,
    reconnectDelay: 5000,
  })

  // Register common data event listeners
  const events = [
    'data:stocks_updated',
    'data:loss_created',
    'data:ingredient_updated',
    'data:recipe_updated',
    'data:department_updated',
    'data:forecast_updated',
  ]

  events.forEach(eventName => {
    const handler = callbacks[eventName]
    if (handler) {
      connection.addEventListener(eventName, handler)
    }
  })

  return connection
}

export default {
  createSseConnection,
  buildSseUrl,
  createNotificationSse,
  createDataStreamSse,
}
