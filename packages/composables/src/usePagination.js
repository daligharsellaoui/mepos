import { ref, computed, readonly } from 'vue'

/**
 * Composable for managing pagination state.
 *
 * @param {number} initialPage - Starting page (default: 1)
 * @param {number} pageSize - Items per page (default: 10)
 * @returns {{ page, pageSize, totalPages, totalItems, startIndex, endIndex, hasNext, hasPrev, nextPage, prevPage, goToPage, setTotal, setPageSize, reset }}
 *
 * @example
 * const pagination = usePagination(1, 15)
 * watch(pagination.page, () => fetchData())
 * // Template: <MepsTable :current-page="pagination.page" :total-pages="pagination.totalPages" @page-change="pagination.goToPage" />
 */
export function usePagination(initialPage = 1, pageSize = 10) {
  const page = ref(initialPage)
  const perPage = ref(pageSize)
  const totalItems = ref(0)

  const totalPages = computed(() =>
    Math.max(1, Math.ceil(totalItems.value / perPage.value))
  )

  const startIndex = computed(() => (page.value - 1) * perPage.value)
  const endIndex = computed(() => Math.min(startIndex.value + perPage.value, totalItems.value))

  const hasNext = computed(() => page.value < totalPages.value)
  const hasPrev = computed(() => page.value > 1)

  function nextPage() {
    if (hasNext.value) page.value++
  }

  function prevPage() {
    if (hasPrev.value) page.value--
  }

  function goToPage(p) {
    const target = Math.max(1, Math.min(p, totalPages.value))
    page.value = target
  }

  function setTotal(total) {
    totalItems.value = total
    // Adjust page if it exceeds new total
    if (page.value > totalPages.value) {
      page.value = totalPages.value
    }
  }

  function setPageSize(size) {
    perPage.value = size
    // Adjust page if needed
    if (page.value > totalPages.value) {
      page.value = totalPages.value
    }
  }

  function reset() {
    page.value = initialPage
    perPage.value = pageSize
    totalItems.value = 0
  }

  // Computed slice for client-side pagination
  function paginate(array) {
    if (!array) return []
    return array.slice(startIndex.value, endIndex.value)
  }

  return {
    page: readonly(page),
    pageSize: readonly(perPage),
    totalPages: readonly(totalPages),
    totalItems: readonly(totalItems),
    startIndex: readonly(startIndex),
    endIndex: readonly(endIndex),
    hasNext: readonly(hasNext),
    hasPrev: readonly(hasPrev),
    nextPage,
    prevPage,
    goToPage,
    setTotal,
    setPageSize,
    reset,
    paginate,
  }
}
