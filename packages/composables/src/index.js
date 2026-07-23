// ============================================================
// mePOS Platform — Shared Vue Composables
// ============================================================

import { ref, onMounted, onUnmounted, computed } from 'vue'

/**
 * Composable for online/offline status detection
 */
export function useOffline() {
  const isOffline = ref(!navigator.onLine)

  function handleOnline() { isOffline.value = false }
  function handleOffline() { isOffline.value = true }

  onMounted(() => {
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
  })

  onUnmounted(() => {
    window.removeEventListener('online', handleOnline)
    window.removeEventListener('offline', handleOffline)
  })

  return { isOffline }
}

/**
 * Generic polling composable for periodic data refresh
 */
export function usePolling(fetcher, intervalMs = 8000, enabled = true) {
  const data = ref(null)
  const loading = ref(true)
  const error = ref(null)
  let intervalId = null

  async function refresh() {
    try {
      const res = await fetcher()
      if (res.status === 'success' && res.data) {
        data.value = res.data
        error.value = null
      }
    } catch (err) {
      error.value = err.message || 'Erreur de chargement'
    } finally {
      loading.value = false
    }
  }

  onMounted(() => {
    if (!enabled) return
    refresh()
    intervalId = setInterval(refresh, intervalMs)
  })

  onUnmounted(() => {
    if (intervalId) clearInterval(intervalId)
  })

  return { data, loading, error, refresh }
}

/**
 * Composable for responsive breakpoint detection
 */
export function useBreakpoint() {
  const width = ref(window.innerWidth)

  function handleResize() {
    width.value = window.innerWidth
  }

  onMounted(() => window.addEventListener('resize', handleResize))
  onUnmounted(() => window.removeEventListener('resize', handleResize))

  const isMobile = computed(() => width.value < 600)
  const isTablet = computed(() => width.value >= 600 && width.value < 900)
  const isDesktop = computed(() => width.value >= 900)
  const isLargeDesktop = computed(() => width.value >= 1440)

  return { width, isMobile, isTablet, isDesktop, isLargeDesktop }
}

/**
 * Composable for managing localStorage with reactive state
 */
export function useLocalStorage(key, defaultValue = null) {
  const stored = ref(defaultValue)

  function read() {
    try {
      const raw = localStorage.getItem(key)
      stored.value = raw ? JSON.parse(raw) : defaultValue
    } catch {
      stored.value = defaultValue
    }
  }

  function write(value) {
    try {
      stored.value = value
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // localStorage unavailable
    }
  }

  function remove() {
    try {
      stored.value = defaultValue
      localStorage.removeItem(key)
    } catch {
      // localStorage unavailable
    }
  }

  onMounted(read)

  return { value: stored, read, write, remove }
}

/**
 * Composable for managing an offline action queue
 */
export function useOfflineQueue() {
  const queue = ref([])

  function load() {
    try {
      const raw = localStorage.getItem('mepos_offline_queue')
      queue.value = raw ? JSON.parse(raw) : []
    } catch {
      queue.value = []
    }
  }

  function save() {
    try {
      localStorage.setItem('mepos_offline_queue', JSON.stringify(queue.value))
    } catch {
      // localStorage unavailable
    }
  }

  function enqueue(action) {
    queue.value.push({
      id: Date.now() + Math.random(),
      ...action,
      timestamp: new Date().toISOString(),
    })
    save()
  }

  function dequeue(id) {
    queue.value = queue.value.filter(a => a.id !== id)
    save()
  }

  function clear() {
    queue.value = []
    save()
  }

  const isEmpty = computed(() => queue.value.length === 0)
  const count = computed(() => queue.value.length)

  onMounted(load)

  return { queue, enqueue, dequeue, clear, isEmpty, count, load }
}

/**
 * Composable for debounced value
 */
export function useDebounce(value, delay = 300) {
  const debouncedValue = ref(value.value !== undefined ? value.value : value)
  let timer = null

  function update(newValue) {
    clearTimeout(timer)
    timer = setTimeout(() => {
      debouncedValue.value = newValue
    }, delay)
  }

  return { value: debouncedValue, update }
}

/**
 * Composable for auto-closing alerts/toasts
 */
export function useAutoClose(duration = 5000) {
  const items = ref([])
  let idCounter = 0

  function add(item) {
    const id = ++idCounter
    items.value.push({ ...item, id })
    setTimeout(() => {
      items.value = items.value.filter(i => i.id !== id)
    }, duration)
  }

  function remove(id) {
    items.value = items.value.filter(i => i.id !== id)
  }

  return { items, add, remove }
}

/**
 * Composable for managing sort state
 */
export function useSort(defaultField = '', defaultOrder = 'asc') {
  const sortField = ref(defaultField)
  const sortOrder = ref(defaultOrder)

  function toggle(field) {
    if (sortField.value === field) {
      sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
    } else {
      sortField.value = field
      sortOrder.value = defaultOrder
    }
  }

  function sort(array) {
    if (!sortField.value) return array
    return [...array].sort((a, b) => {
      const aVal = a[sortField.value]
      const bVal = b[sortField.value]
      if (aVal == null) return 1
      if (bVal == null) return -1
      const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0
      return sortOrder.value === 'asc' ? cmp : -cmp
    })
  }

  return { sortField, sortOrder, toggle, sort }
}

/**
 * Composable for managing filter state
 */
export function useFilters(defaultFilters = {}) {
  const filters = ref({ ...defaultFilters })

  function set(key, value) {
    filters.value[key] = value
  }

  function reset() {
    filters.value = { ...defaultFilters }
  }

  function apply(array) {
    let result = [...array]
    Object.entries(filters.value).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined) return
      result = result.filter(item => {
        const itemVal = item[key]
        if (typeof itemVal === 'string') {
          return itemVal.toLowerCase().includes(String(value).toLowerCase())
        }
        return itemVal === value
      })
    })
    return result
  }

  return { filters, set, reset, apply }
}

export default {
  useOffline,
  usePolling,
  useBreakpoint,
  useLocalStorage,
  useOfflineQueue,
  useDebounce,
  useAutoClose,
  useSort,
  useFilters,
}
