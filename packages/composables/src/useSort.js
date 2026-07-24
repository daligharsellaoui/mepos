import { ref } from 'vue'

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
