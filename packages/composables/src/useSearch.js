import { ref, computed, watch, readonly } from 'vue'

/**
 * Composable for managing search/filter with debounced value.
 *
 * @param {number} debounceMs - Debounce delay in ms (default: 300)
 * @returns {{ query, debouncedQuery, setQuery, clear, isSearching }}
 *
 * @example
 * const search = useSearch(400)
 * watch(search.debouncedQuery, (q) => fetchResults(q))
 * // Template: <Input v-model="search.query" placeholder="Search..." />
 */
export function useSearch(debounceMs = 300) {
  const query = ref('')
  const debouncedQuery = ref('')
  let timerId = null

  // Watch query and debounce
  watch(query, (val) => {
    if (timerId) clearTimeout(timerId)
    timerId = setTimeout(() => {
      debouncedQuery.value = val
    }, debounceMs)
  })

  function setQuery(value) {
    query.value = value
  }

  function clear() {
    query.value = ''
    debouncedQuery.value = ''
    if (timerId) clearTimeout(timerId)
  }

  const isSearching = computed(() => debouncedQuery.value.length > 0)

  return {
    query,
    debouncedQuery: readonly(debouncedQuery),
    setQuery,
    clear,
    isSearching,
  }
}
