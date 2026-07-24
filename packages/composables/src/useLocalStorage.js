import { ref, onMounted } from 'vue'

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
