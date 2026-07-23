<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  columns: { type: Array, required: true }, // [{ key, label, sortable, filterable, width, align, formatter(value, row)? }]
  rows: { type: Array, required: true },
  loading: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  sortable: { type: Boolean, default: true },
  filterable: { type: Boolean, default: false },
  paginated: { type: Boolean, default: false },
  pageSize: { type: Number, default: 20 },
  emptyText: { type: String, default: 'Aucune donnée' },
  emptyIcon: { type: String, default: '📦' },
  striped: { type: Boolean, default: false },
  hoverable: { type: Boolean, default: true },
  dense: { type: Boolean, default: false },
})

const emit = defineEmits(['sort', 'filter', 'select', 'rowClick'])

// ── Sorting ──
const sortField = ref('')
const sortOrder = ref('asc')

function toggleSort(column) {
  if (!column.sortable) return
  if (sortField.value === column.key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortField.value = column.key
    sortOrder.value = 'asc'
  }
  emit('sort', { field: sortField.value, order: sortOrder.value })
}

const sortIndicator = computed(() => {
  if (!sortField.value) return {}
  return {
    [sortField.value]: sortOrder.value,
  }
})

// ── Filtering ──
const filterText = ref('')
const activeFilters = ref({})

function setFilter(columnKey, value) {
  activeFilters.value[columnKey] = value
}

// ── Selection ──
const selectedKeys = ref(new Set())

function toggleSelect(row, key) {
  const k = key ?? row.id
  if (selectedKeys.value.has(k)) selectedKeys.value.delete(k)
  else selectedKeys.value.add(k)
  emit('select', [...selectedKeys.value])
}

function toggleSelectAll() {
  if (selectedKeys.value.size === filteredRows.value.length) {
    selectedKeys.value.clear()
  } else {
    filteredRows.value.forEach(row => selectedKeys.value.add(row.id))
  }
  emit('select', [...selectedKeys.value])
}

const allSelected = computed(() =>
  filteredRows.value.length > 0 && selectedKeys.value.size === filteredRows.value.length
)

// ── Data Processing ──
const filteredRows = computed(() => {
  let result = [...props.rows]
  // Text search
  if (filterText.value) {
    const search = filterText.value.toLowerCase()
    result = result.filter(row =>
      props.columns.some(col => {
        const val = row[col.key]
        return val != null && String(val).toLowerCase().includes(search)
      })
    )
  }
  // Column filters
  Object.entries(activeFilters.value).forEach(([key, value]) => {
    if (!value) return
    result = result.filter(row => String(row[key] || '').toLowerCase().includes(String(value).toLowerCase()))
  })
  return result
})

const sortedRows = computed(() => {
  if (!sortField.value) return filteredRows.value
  return [...filteredRows.value].sort((a, b) => {
    const aVal = a[sortField.value]
    const bVal = b[sortField.value]
    if (aVal == null) return 1
    if (bVal == null) return -1
    const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0
    return sortOrder.value === 'asc' ? cmp : -cmp
  })
})

// ── Pagination ──
const currentPage = ref(1)
const totalPages = computed(() => Math.max(1, Math.ceil(sortedRows.value.length / props.pageSize)))

const pagedRows = computed(() => {
  if (!props.paginated) return sortedRows.value
  const start = (currentPage.value - 1) * props.pageSize
  return sortedRows.value.slice(start, start + props.pageSize)
})

watch(totalPages, (pages) => {
  if (currentPage.value > pages) currentPage.value = pages
})

function goToPage(page) {
  if (page >= 1 && page <= totalPages.value) currentPage.value = page
}

const paginationPages = computed(() => {
  const total = totalPages.value
  const current = currentPage.value
  const pages = []

  if (total <= 7) {
    for (let i = 1; i <= total; i++) pages.push(i)
    return pages
  }

  // Always show first page
  pages.push(1)

  if (current > 3) pages.push('...')

  // Pages around current
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let i = start; i <= end; i++) pages.push(i)

  if (current < total - 2) pages.push('...')

  // Always show last page
  if (total > 1) pages.push(total)

  return pages
})

// ── Formatting ──
function formatCell(col, row) {
  if (col.formatter) return col.formatter(row[col.key], row)
  return row[col.key]
}

function cellAlign(col) {
  return col.align || 'left'
}

// ── Click ──
function handleRowClick(row) {
  emit('rowClick', row)
}
</script>

<template>
  <div class="datagrid-wrapper">
    <!-- Toolbar -->
    <div
      v-if="filterable"
      class="datagrid-toolbar"
    >
      <div class="datagrid-search">
        <svg
          class="datagrid-search-icon"
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          v-model="filterText"
          class="datagrid-search-input"
          placeholder="Rechercher..."
          type="text"
        >
      </div>
      <div class="datagrid-total">
        {{ filteredRows.length }} résultat{{ filteredRows.length !== 1 ? 's' : '' }}
      </div>
    </div>

    <!-- Table -->
    <div class="datagrid-table-wrapper">
      <table class="datagrid-table">
        <thead>
          <tr>
            <th
              v-if="selectable"
              class="datagrid-checkbox-th"
            >
              <input
                type="checkbox"
                :checked="allSelected"
                @change="toggleSelectAll"
              >
            </th>
            <th
              v-for="col in columns"
              :key="col.key"
              :class="{
                'datagrid-sortable': col.sortable,
                'datagrid-sorted-asc': sortIndicator[col.key] === 'asc',
                'datagrid-sorted-desc': sortIndicator[col.key] === 'desc',
              }"
              :style="{
                width: col.width || 'auto',
                textAlign: col.align || 'left',
              }"
              @click="toggleSort(col)"
            >
              <span class="datagrid-th-content">
                {{ col.label }}
                <span
                  v-if="col.sortable"
                  class="datagrid-sort-icon"
                >
                  <svg
                    v-if="sortIndicator[col.key] === 'asc'"
                    xmlns="http://www.w3.org/2000/svg"
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <polyline points="18 15 12 9 6 15" />
                  </svg>
                  <svg
                    v-else-if="sortIndicator[col.key] === 'desc'"
                    xmlns="http://www.w3.org/2000/svg"
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                  <svg
                    v-else
                    xmlns="http://www.w3.org/2000/svg"
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    style="opacity: 0.3;"
                  >
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <polyline points="19 12 12 19 5 12" />
                  </svg>
                </span>
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          <!-- Loading State -->
          <tr v-if="loading">
            <td
              :colspan="columns.length + (selectable ? 1 : 0)"
              class="datagrid-loading"
            >
              <div
                v-for="i in 3"
                :key="i"
                class="skeleton"
                style="height: 16px; margin-bottom: 8px; border-radius: 4px;"
              />
            </td>
          </tr>
          <!-- Empty State -->
          <tr v-else-if="pagedRows.length === 0">
            <td
              :colspan="columns.length + (selectable ? 1 : 0)"
              class="datagrid-empty"
            >
              <div class="empty-state">
                <div class="empty-state-icon">{{ emptyIcon }}</div>
                <div class="empty-state-title">{{ emptyText }}</div>
              </div>
            </td>
          </tr>
          <!-- Data Rows -->
          <tr
            v-for="(row, i) in pagedRows"
            :key="row.id || i"
            :class="{
              'datagrid-row-hover': hoverable,
              'datagrid-row-striped': striped && i % 2 === 1,
              'datagrid-row-selected': selectable && selectedKeys.has(row.id),
            }"
            @click="handleRowClick(row)"
          >
            <td
              v-if="selectable"
              class="datagrid-checkbox-td"
              @click.stop
            >
              <input
                type="checkbox"
                :checked="selectedKeys.has(row.id)"
                @change="toggleSelect(row, row.id)"
              >
            </td>
            <td
              v-for="col in columns"
              :key="col.key"
              :style="{ textAlign: cellAlign(col) }"
              :data-label="col.label"
            >
              {{ formatCell(col, row) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div
      v-if="paginated && totalPages > 1"
      class="datagrid-pagination"
    >
      <span class="pagination-info">
        Page {{ currentPage }} sur {{ totalPages }}
        ({{ sortedRows.length }} résultat{{ sortedRows.length !== 1 ? 's' : '' }})
      </span>
      <div class="pagination">
        <button
          class="touch-btn touch-btn-sm touch-btn-secondary pagination-btn"
          :disabled="currentPage <= 1"
          @click="goToPage(currentPage - 1)"
        >
          ←
        </button>
        <template v-for="page in paginationPages" :key="page">
          <span
            v-if="page === '...'"
            class="pagination-ellipsis"
          >…</span>
          <button
            v-else
            class="pagination-dot"
            :class="{ active: page === currentPage }"
            @click="goToPage(page)"
          >
            {{ page }}
          </button>
        </template>
        <button
          class="touch-btn touch-btn-sm touch-btn-secondary pagination-btn"
          :disabled="currentPage >= totalPages"
          @click="goToPage(currentPage + 1)"
        >
          →
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.datagrid-wrapper {
  display: flex;
  flex-direction: column;
  gap: 0;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-color);
  background: var(--bg-card);
  overflow: hidden;
}

/* Toolbar */
.datagrid-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--border-color);
  gap: 1rem;
  flex-wrap: wrap;
}

.datagrid-search {
  position: relative;
  flex: 1;
  min-width: 200px;
}

.datagrid-search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.datagrid-search-input {
  width: 100%;
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  padding: 0.55rem 0.75rem 0.55rem 2.2rem;
  border-radius: var(--radius-sm);
  font-size: 0.85rem;
  font-weight: 500;
  outline: none;
  font-family: var(--font-sans);
  transition: border-color 0.2s ease;
}

.datagrid-search-input:focus {
  border-color: var(--indigo);
}

.datagrid-total {
  font-size: 0.8rem;
  color: var(--text-muted);
  white-space: nowrap;
}

/* Table */
.datagrid-table-wrapper {
  overflow-x: auto;
}

.datagrid-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

.datagrid-table th {
  background: rgba(0, 0, 0, 0.15);
  padding: 0.85rem 1rem;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border-bottom: 1px solid var(--border-color);
  user-select: none;
}

.datagrid-table td {
  padding: 0.85rem 1rem;
  font-size: 0.875rem;
  border-bottom: 1px solid var(--border-color);
  color: var(--text-secondary);
}

.datagrid-table tr:last-child td {
  border-bottom: none;
}

/* Sorting */
.datagrid-sortable {
  cursor: pointer;
  transition: color 0.15s ease;
}

.datagrid-sortable:hover {
  color: var(--text-primary);
}

.datagrid-th-content {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.datagrid-sort-icon {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

/* Row states */
.datagrid-row-hover:hover td {
  background: rgba(255, 255, 255, 0.01);
  color: var(--text-primary);
}

.datagrid-row-striped td {
  background: rgba(255, 255, 255, 0.015);
}

.datagrid-row-selected td {
  background: rgba(99, 102, 241, 0.04);
}

/* Selection */
.datagrid-checkbox-th,
.datagrid-checkbox-td {
  width: 48px;
  text-align: center !important;
}

.datagrid-checkbox-th input,
.datagrid-checkbox-td input {
  accent-color: var(--indigo);
  width: 16px;
  height: 16px;
  cursor: pointer;
}

/* Loading */
.datagrid-loading {
  padding: 1.5rem 1rem;
}

/* Empty */
.datagrid-empty .empty-state {
  padding: 2rem 1rem;
}

/* Pagination */
.pagination-ellipsis {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: var(--text-muted);
  font-size: 0.85rem;
  user-select: none;
}

.datagrid-pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-top: 1px solid var(--border-color);
  flex-wrap: wrap;
  gap: 0.5rem;
}

/* Column density */
.datagrid-table.dense th,
.datagrid-table.dense td {
  padding: 0.5rem 0.75rem;
}

/* Mobile responsive */
@media (max-width: 600px) {
  .datagrid-table thead {
    display: none;
  }
  .datagrid-table,
  .datagrid-table tbody,
  .datagrid-table tr,
  .datagrid-table td {
    display: block;
    width: 100%;
  }
  .datagrid-table tr {
    margin-bottom: 0.75rem;
    background: rgba(255, 255, 255, 0.01);
    border-radius: var(--radius-md);
    border: 1px solid var(--border-color);
    padding: 0.75rem 1rem;
  }
  .datagrid-table td {
    border: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.03);
    padding: 0.5rem 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    text-align: right;
    font-size: 0.85rem;
    min-height: 44px;
  }
  .datagrid-table td:last-child {
    border-bottom: none;
  }
  .datagrid-table td::before {
    content: attr(data-label);
    font-weight: 700;
    color: var(--text-secondary);
    text-transform: uppercase;
    font-size: 0.7rem;
    letter-spacing: 0.05em;
    flex-shrink: 0;
    margin-right: 0.5rem;
  }
  .datagrid-pagination {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }
}
</style>
