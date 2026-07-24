import { ref } from 'vue'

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
