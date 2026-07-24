import { ref } from 'vue'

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
