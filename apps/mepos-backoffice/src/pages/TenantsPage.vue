<script setup>
import { ref, onMounted, watch } from 'vue'
import { api } from '../api'
import { useRouter } from 'vue-router'
import { renderIcon } from '@mepos/icons'

const router = useRouter()
const tenants = ref([])
const total = ref(0)
const loading = ref(true)
const search = ref('')
const statusFilter = ref('')
const planFilter = ref('')
const page = ref(1)
const limit = 20

async function fetchTenants() {
  loading.value = true
  try {
    const params = { page: page.value, limit }
    if (search.value) params.search = search.value
    if (statusFilter.value) params.status = statusFilter.value
    if (planFilter.value) params.plan = planFilter.value
    const { data } = await api.getTenants(params)
    tenants.value = data.data
    total.value = data.total
  } catch (e) {
    console.error('Failed to load tenants', e)
  }
  loading.value = false
}

watch(search, () => { page.value = 1; fetchTenants() })
watch(statusFilter, () => { page.value = 1; fetchTenants() })
watch(planFilter, () => { page.value = 1; fetchTenants() })

function getStatusColor(status) {
  switch (status) {
    case 'active': return 'var(--green)'
    case 'trial': return 'var(--amber)'
    case 'suspended': return 'var(--coral)'
    case 'cancelled': return 'var(--text-muted)'
    default: return 'var(--text-muted)'
  }
}

function viewTenant(id) {
  router.push(`/tenants/${id}`)
}

async function suspendTenant(tenant) {
  if (!confirm(`Suspend ${tenant.restaurant_name}?`)) return
  await api.suspendTenant(tenant.id, 'manual')
  fetchTenants()
}

async function reactivateTenant(tenant) {
  if (!confirm(`Reactivate ${tenant.restaurant_name}?`)) return
  await api.reactivateTenant(tenant.id)
  fetchTenants()
}

onMounted(fetchTenants)
</script>

<template>
  <div class="tenants-page">
    <div class="page-toolbar">
      <div class="toolbar-left">
        <div class="search-box">
          <span class="search-icon" v-html="renderIcon('search', 16)" />
          <input v-model="search" placeholder="Search tenants..." class="search-input" />
        </div>
        <select v-model="statusFilter" class="filter-select">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="trial">Trial</option>
          <option value="suspended">Suspended</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select v-model="planFilter" class="filter-select">
          <option value="">All Plans</option>
          <option value="starter">Starter</option>
          <option value="professional">Professional</option>
          <option value="enterprise">Enterprise</option>
        </select>
      </div>
      <div class="toolbar-right">
        <span class="total-count">{{ total }} tenants</span>
      </div>
    </div>

    <div v-if="loading" class="loading-state">Loading...</div>
    <div v-else class="table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th>Restaurant</th>
            <th>Subdomain</th>
            <th>Status</th>
            <th>Plan</th>
            <th>Owner</th>
            <th>Users</th>
            <th>Agent</th>
            <th>Created</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in tenants" :key="t.id" @click="viewTenant(t.id)" class="clickable-row">
            <td class="cell-primary">{{ t.restaurant_name }}</td>
            <td>{{ t.subdomain }}.{{ t.custom_domain ? ' → ' + t.custom_domain : 'mepos.app' }}</td>
            <td><span class="status-badge" :style="{ background: getStatusColor(t.status) + '20', color: getStatusColor(t.status), borderColor: getStatusColor(t.status) + '40' }">{{ t.status }}</span></td>
            <td>{{ t.plan }}</td>
            <td>{{ t.owner_name || '-' }}</td>
            <td>{{ t.active_users }}</td>
            <td><span class="status-dot" :class="t.agent_status" />{{ t.agent_status }}</td>
            <td>{{ new Date(t.created_at).toLocaleDateString() }}</td>
            <td class="actions-cell" @click.stop>
              <button v-if="t.status !== 'suspended'" class="btn-sm btn-danger" @click="suspendTenant(t)" title="Suspend">Suspend</button>
              <button v-if="t.status === 'suspended'" class="btn-sm btn-success" @click="reactivateTenant(t)" title="Reactivate">Reactivate</button>
              <button class="btn-sm" @click="viewTenant(t.id)" title="View">View</button>
            </td>
          </tr>
          <tr v-if="tenants.length === 0">
            <td colspan="9" class="empty-cell">No tenants found</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.page-toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.5rem; }
.toolbar-left { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
.toolbar-right { display: flex; align-items: center; gap: 0.5rem; }
.search-box { display: flex; align-items: center; gap: 0.5rem; padding: 0.4rem 0.75rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); }
.search-icon { display: flex; color: var(--text-muted); }
.search-input { border: none; background: transparent; color: var(--text-primary); font-size: 0.8rem; outline: none; width: 200px; }
.filter-select { padding: 0.4rem 0.5rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); color: var(--text-primary); font-size: 0.8rem; outline: none; }
.total-count { font-size: 0.8rem; color: var(--text-muted); }
.table-container { background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden; }
.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 0.65rem 0.75rem; font-size: 0.7rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; border-bottom: 1px solid var(--border-color); background: rgba(255,255,255,0.02); }
.data-table td { padding: 0.6rem 0.75rem; font-size: 0.8rem; color: var(--text-secondary); border-bottom: 1px solid rgba(255,255,255,0.03); }
.clickable-row { cursor: pointer; transition: background 0.1s; }
.clickable-row:hover { background: rgba(255,255,255,0.02); }
.cell-primary { font-weight: 600; color: var(--text-primary); }
.status-badge { display: inline-flex; padding: 0.15rem 0.5rem; border-radius: 12px; font-size: 0.7rem; font-weight: 600; border: 1px solid; }
.status-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; margin-right: 0.35rem; }
.status-dot.online { background: var(--green); }
.status-dot.offline { background: var(--text-muted); }
.status-dot.error { background: var(--coral); }
.status-dot.disabled { background: var(--amber); }
.actions-cell { display: flex; gap: 0.35rem; }
.btn-sm { padding: 0.25rem 0.5rem; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background: transparent; color: var(--text-secondary); font-size: 0.7rem; cursor: pointer; }
.btn-sm:hover { border-color: var(--indigo); color: var(--indigo-light); }
.btn-danger:hover { border-color: var(--coral); color: var(--coral); }
.btn-success:hover { border-color: var(--green); color: var(--green); }
.empty-cell { text-align: center; padding: 2rem !important; color: var(--text-muted); }
.loading-state { display: flex; align-items: center; justify-content: center; min-height: 200px; color: var(--text-muted); }
</style>
