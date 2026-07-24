<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'

const logs = ref([])
const total = ref(0)
const loading = ref(true)
const search = ref('')
const severityFilter = ref('')

async function fetch() {
  loading.value = true
  try {
    const params = { limit: 50 }
    if (search.value) params.search = search.value
    if (severityFilter.value) params.severity = severityFilter.value
    const { data } = await api.getAuditLogs(params)
    logs.value = data.data
    total.value = data.total
  } catch (e) { console.error(e) }
  loading.value = false
}

function getSeverityColor(s) {
  switch (s) {
    case 'critical': return '#dc2626'
    case 'error': return 'var(--coral)'
    case 'warning': return '#f59e0b'
    case 'notice': return 'var(--amber)'
    case 'info': return 'var(--indigo)'
    default: return 'var(--text-muted)'
  }
}

onMounted(fetch)
</script>

<template>
  <div>
    <div class="page-toolbar">
      <div class="toolbar-left">
        <div class="search-box">
          <input v-model="search" placeholder="Search logs..." class="search-input" @keyup.enter="fetch" />
        </div>
        <select v-model="severityFilter" @change="fetch" class="filter-select">
          <option value="">All Severity</option>
          <option value="info">Info</option>
          <option value="notice">Notice</option>
          <option value="warning">Warning</option>
          <option value="error">Error</option>
          <option value="critical">Critical</option>
        </select>
        <button class="btn-sm" @click="fetch">Refresh</button>
      </div>
      <div class="toolbar-right"><span class="total-count">{{ total }} entries</span></div>
    </div>
    <div v-if="loading" class="loading-state">Loading...</div>
    <div v-else class="log-list">
      <div v-for="log in logs" :key="log.id" class="log-item">
        <div class="log-severity" :style="{ background: getSeverityColor(log.severity) + '20', color: getSeverityColor(log.severity) }">{{ log.severity }}</div>
        <div class="log-content">
          <div class="log-header">
            <span class="log-title">{{ log.title }}</span>
            <span class="log-event">{{ log.event_type }}</span>
          </div>
          <p v-if="log.description" class="log-desc">{{ log.description }}</p>
          <div class="log-meta">
            <span>{{ log.performed_by_name || 'System' }}</span>
            <span v-if="log.tenant_name">{{ log.tenant_name }}</span>
            <span>{{ new Date(log.occurred_at).toLocaleString() }}</span>
          </div>
        </div>
      </div>
      <div v-if="logs.length === 0" class="empty-state">No audit log entries found</div>
    </div>
  </div>
</template>

<style scoped>
.page-toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.5rem; }
.toolbar-left, .toolbar-right { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
.search-box { display: flex; }
.search-input { padding: 0.4rem 0.75rem; border-radius: var(--radius-md); border: 1px solid var(--border-color); background: var(--bg-sidebar); color: var(--text-primary); font-size: 0.8rem; outline: none; width: 250px; }
.filter-select { padding: 0.4rem 0.5rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); color: var(--text-primary); font-size: 0.8rem; }
.btn-sm { padding: 0.3rem 0.6rem; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background: transparent; color: var(--text-secondary); font-size: 0.75rem; cursor: pointer; }
.total-count { font-size: 0.8rem; color: var(--text-muted); }
.log-list { display: flex; flex-direction: column; gap: 0.35rem; }
.log-item { display: flex; gap: 0.75rem; padding: 0.75rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); }
.log-severity { width: 60px; height: 22px; display: flex; align-items: center; justify-content: center; border-radius: 4px; font-size: 0.6rem; font-weight: 700; text-transform: uppercase; flex-shrink: 0; margin-top: 2px; }
.log-content { flex: 1; min-width: 0; }
.log-header { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.15rem; }
.log-title { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); }
.log-event { font-size: 0.65rem; color: var(--text-muted); padding: 0.1rem 0.35rem; background: rgba(255,255,255,0.05); border-radius: 4px; }
.log-desc { font-size: 0.75rem; color: var(--text-secondary); margin: 0.15rem 0; }
.log-meta { display: flex; gap: 0.75rem; font-size: 0.65rem; color: var(--text-muted); }
.loading-state, .empty-state { display: flex; align-items: center; justify-content: center; min-height: 200px; color: var(--text-muted); }
</style>
