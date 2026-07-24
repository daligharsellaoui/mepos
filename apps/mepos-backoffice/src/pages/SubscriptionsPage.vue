<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { renderIcon } from '@mepos/icons'

const subscriptions = ref([])
const total = ref(0)
const loading = ref(true)
const statusFilter = ref('')

async function fetch() {
  loading.value = true
  try {
    const params = { page: 1, limit: 50 }
    if (statusFilter.value) params.status = statusFilter.value
    const { data } = await api.getSubscriptions(params)
    subscriptions.value = data.data
    total.value = data.total
  } catch (e) { console.error(e) }
  loading.value = false
}

function getStatusColor(s) {
  switch (s) {
    case 'active': return 'var(--green)'
    case 'trial': return 'var(--amber)'
    case 'suspended': case 'expired': case 'cancelled': return 'var(--coral)'
    case 'payment_pending': return '#f59e0b'
    default: return 'var(--text-muted)'
  }
}

onMounted(fetch)
</script>

<template>
  <div>
    <div class="page-toolbar">
      <div class="toolbar-left">
        <select v-model="statusFilter" @change="fetch" class="filter-select">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="trial">Trial</option>
          <option value="expired">Expired</option>
          <option value="suspended">Suspended</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      <div class="toolbar-right"><span class="total-count">{{ total }} subscriptions</span></div>
    </div>
    <div v-if="loading" class="loading-state">Loading...</div>
    <div v-else class="table-container">
      <table class="data-table">
        <thead><tr><th>Tenant</th><th>Plan</th><th>Status</th><th>Price</th><th>Billing</th><th>Start</th><th>End</th><th>Auto Renew</th></tr></thead>
        <tbody>
          <tr v-for="s in subscriptions" :key="s.id">
            <td class="cell-primary">{{ s.tenant?.restaurant_name || `Tenant #${s.tenant_id}` }}</td>
            <td>{{ s.plan_name }}</td>
            <td><span class="status-badge" :style="{ background: getStatusColor(s.status) + '20', color: getStatusColor(s.status) }">{{ s.status }}</span></td>
            <td>{{ s.price }} {{ s.currency }}</td>
            <td>{{ s.billing_cycle }}</td>
            <td>{{ new Date(s.start_date).toLocaleDateString() }}</td>
            <td>{{ s.end_date ? new Date(s.end_date).toLocaleDateString() : '-' }}</td>
            <td>{{ s.auto_renew ? 'Yes' : 'No' }}</td>
          </tr>
          <tr v-if="subscriptions.length === 0"><td colspan="8" class="empty-cell">No subscriptions found</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.page-toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; }
.toolbar-left { display: flex; align-items: center; gap: 0.5rem; }
.toolbar-right { display: flex; align-items: center; gap: 0.5rem; }
.filter-select { padding: 0.4rem 0.5rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); color: var(--text-primary); font-size: 0.8rem; outline: none; }
.total-count { font-size: 0.8rem; color: var(--text-muted); }
.table-container { background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden; }
.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 0.65rem 0.75rem; font-size: 0.7rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; border-bottom: 1px solid var(--border-color); background: rgba(255,255,255,0.02); }
.data-table td { padding: 0.6rem 0.75rem; font-size: 0.8rem; color: var(--text-secondary); border-bottom: 1px solid rgba(255,255,255,0.03); }
.cell-primary { font-weight: 600; color: var(--text-primary); }
.status-badge { display: inline-flex; padding: 0.15rem 0.5rem; border-radius: 12px; font-size: 0.7rem; font-weight: 600; }
.empty-cell { text-align: center; padding: 2rem !important; color: var(--text-muted); }
.loading-state { display: flex; align-items: center; justify-content: center; min-height: 200px; color: var(--text-muted); }
</style>
