import { ref, computed, onMounted } from 'vue'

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
