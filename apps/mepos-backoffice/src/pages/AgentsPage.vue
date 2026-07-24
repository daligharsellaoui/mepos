<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'

const tenants = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    const { data } = await api.getTenants({ limit: 100 })
    tenants.value = data.data.filter(t => t.agent_status)
  } catch (e) { console.error(e) }
  loading.value = false
})
</script>

<template>
  <div>
    <div class="section-header"><h2 class="section-title">Sync Agents</h2></div>
    <div v-if="loading" class="loading-state">Loading...</div>
    <div v-else class="table-container">
      <table class="data-table">
        <thead><tr><th>Tenant</th><th>Status</th><th>POS Type</th><th>Version</th><th>Last Login</th></tr></thead>
        <tbody>
          <tr v-for="t in tenants" :key="t.id">
            <td class="cell-primary">{{ t.restaurant_name }}</td>
            <td><span class="status-dot" :class="t.agent_status" />{{ t.agent_status }}</td>
            <td>{{ t.pos_type || '-' }}</td>
            <td>{{ t.current_version || '-' }}</td>
            <td>{{ t.last_login_at ? new Date(t.last_login_at).toLocaleDateString() : '-' }}</td>
          </tr>
          <tr v-if="tenants.length === 0"><td colspan="5" class="empty-cell">No agents found</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.section-header { margin-bottom: 1rem; }
.section-title { font-size: 1.1rem; font-weight: 700; color: var(--text-primary); margin: 0; }
.table-container { background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden; }
.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 0.65rem 0.75rem; font-size: 0.7rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; border-bottom: 1px solid var(--border-color); }
.data-table td { padding: 0.6rem 0.75rem; font-size: 0.8rem; color: var(--text-secondary); border-bottom: 1px solid rgba(255,255,255,0.03); }
.cell-primary { font-weight: 600; color: var(--text-primary); }
.status-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; margin-right: 0.35rem; }
.status-dot.online { background: var(--green); }
.status-dot.offline { background: var(--text-muted); }
.status-dot.error { background: var(--coral); }
.status-dot.disabled { background: var(--amber); }
.empty-cell { text-align: center; padding: 2rem !important; color: var(--text-muted); }
.loading-state { display: flex; align-items: center; justify-content: center; min-height: 200px; color: var(--text-muted); }
</style>
