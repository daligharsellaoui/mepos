import { ref, provide, inject } from 'vue'

const TOAST_KEY = 'mepos_toast'
let toastIdCounter = 0

const typeIconMap = {
  success: 'check-circle',
  error: 'x-circle',
  warning: 'alert-triangle',
  info: 'info',
  critical: 'alert-octagon',
}

const typeColorMap = {
  success: 'var(--emerald)',
  error: 'var(--coral)',
  warning: 'var(--amber)',
  info: 'var(--blue)',
  critical: '#dc2626',
}

const typeBorderMap = {
  success: 'rgba(16, 185, 129, 0.2)',
  error: 'rgba(239, 68, 68, 0.2)',
  warning: 'rgba(245, 158, 11, 0.2)',
  info: 'rgba(59, 130, 246, 0.2)',
  critical: 'rgba(220, 38, 38, 0.3)',
}

/**
 * Provider-side: call once at app root (e.g., App.vue or ToastProvider)
 * to make addToast available to all descendants.
 */
export function provideToast() {
  const toasts = ref([])

  function addToast(messageOrObj, typeOrFallback = 'success', options = {}) {
    // Support both calling conventions:
    //   addToast('message') or addToast({ type, title, message })
    let message, type, title, duration

    if (typeof messageOrObj === 'object' && messageOrObj !== null) {
      message = messageOrObj.message || ''
      type = messageOrObj.type || 'success'
      title = messageOrObj.title || ''
      duration = messageOrObj.duration ?? 4000
    } else {
      message = messageOrObj
      type = typeOrFallback
      title = options.title || ''
      duration = options.duration ?? 4000
    }

    const id = ++toastIdCounter
    const toast = {
      id, message, type, title, duration, timestamp: Date.now(),
      icon: typeIconMap[type] || 'info',
      color: typeColorMap[type] || 'var(--blue)',
      border: typeBorderMap[type] || 'rgba(59, 130, 246, 0.2)',
    }
    toasts.value.push(toast)

    if (duration > 0) {
      setTimeout(() => removeToast(id), duration)
    }

    return id
  }

  function removeToast(id) {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  function clearToasts() {
    toasts.value = []
  }

  provide(TOAST_KEY, {
    addToast,
    removeToast,
    clearToasts,
  })

  return { toasts, addToast, removeToast, clearToasts }
}

/**
 * Consumer-side: call in any descendant component to get addToast.
 */
export function useToast() {
  const toastApi = inject(TOAST_KEY, null)

  if (!toastApi) {
    // Fallback: dispatch custom event if no provider is set up
    const fallbackAddToast = (messageOrObj, typeOrFallback = 'success', options = {}) => {
      let message, type, title
      if (typeof messageOrObj === 'object' && messageOrObj !== null) {
        message = messageOrObj.message || ''
        type = messageOrObj.type || 'success'
        title = messageOrObj.title || ''
      } else {
        message = messageOrObj
        type = typeOrFallback
        title = options.title || ''
      }
      const event = new CustomEvent('toast', {
        detail: { message, type, title },
      })
      window.dispatchEvent(event)
      return -1
    }
    return {
      addToast: fallbackAddToast,
      removeToast: () => {},
      clearToasts: () => {},
    }
  }

  return toastApi
}

/**
 * Shortcut composables for common toast types
 */
export function useSuccessToast() {
  const { addToast } = useToast()
  return (message, options) => addToast(message, 'success', options)
}

export function useErrorToast() {
  const { addToast } = useToast()
  return (message, options) => addToast(message, 'error', options)
}

export function useWarningToast() {
  const { addToast } = useToast()
  return (message, options) => addToast(message, 'warning', options)
}

export function useInfoToast() {
  const { addToast } = useToast()
  return (message, options) => addToast(message, 'info', options)
}
