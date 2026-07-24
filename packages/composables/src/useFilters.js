import { ref } from 'vue'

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
