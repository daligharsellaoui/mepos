<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { formatCurrency } from '@mepos/utils'
import { renderIcon } from '@mepos/icons'
import { useRouter } from 'vue-router'

const router = useRouter()
const dashboard = ref(null)
const loading = ref(true)

const statCards = [
  { key: 'total_tenants', label: 'Total Tenants', icon: 'users', color: 'var(--indigo)' },
  { key: 'active_tenants', label: 'Active', icon: 'checkCircle', color: 'var(--green)' },
  { key: 'pending_trials', label: 'Trials', icon: 'clock', color: 'var(--amber)' },
  { key: 'active_subscriptions', label: 'Subscriptions', icon: 'tag', color: 'var(--indigo-light)' },
  { key: 'mrr', label: 'MRR', icon: 'trendingUp', color: 'var(--green)', currency: true },
  { key: 'arr', label: 'ARR', icon: 'trendingUp', color: 'var(--indigo)', currency: true },
  { key: 'total_users', label: 'Total Users', icon: 'user', color: 'var(--indigo-light)' },
  { key: 'connected_agents', label: 'Connected Agents', icon: 'database', color: 'var(--green)' },
]

onMounted(async () => {
  try {
    const { data } = await api.getDashboard()
    dashboard.value = data.data
  } catch (e) {
    console.error('Failed to load dashboard', e)
  }
  loading.value = false
})
</script>

<template>
  <div class="dashboard">
    <div v-if="loading" class="loading-state">Loading dashboard...</div>
    <template v-else-if="dashboard">
      <div class="stats-grid">
        <div v-for="stat in statCards" :key="stat.key" class="stat-card" @click="stat.key === 'total_tenants' || stat.key === 'active_tenants' || stat.key === 'pending_trials' ? router.push('/tenants') : undefined">
          <div class="stat-icon" :style="{ background: stat.color + '15', color: stat.color }">
            <span v-html="renderIcon(stat.icon, 22)" />
          </div>
          <div class="stat-info">
            <span class="stat-value">{{ stat.currency ? formatCurrency(dashboard[stat.key] || 0) : (dashboard[stat.key] ?? 0) }}</span>
            <span class="stat-label">{{ stat.label }}</span>
          </div>
        </div>
      </div>

      <div class="dashboard-grid">
        <div class="dashboard-card">
          <div class="card-header">
            <h3 class="card-title">Recent Activity</h3>
            <router-link to="/audit-logs" class="card-link">View all</router-link>
          </div>
          <div class="activity-list">
            <div v-for="log in dashboard.recent_activity" :key="log.id" class="activity-item">
              <div class="activity-dot" :class="log.severity" />
              <div class="activity-content">
                <span class="activity-title">{{ log.title }}</span>
                <span class="activity-desc">{{ log.description }}</span>
              </div>
              <span class="activity-time">{{ new Date(log.occurred_at).toLocaleDateString() }}</span>
            </div>
          </div>
        </div>

        <div class="dashboard-card">
          <div class="card-header">
            <h3 class="card-title">Platform Metrics</h3>
          </div>
          <div class="metrics-list">
            <div class="metric-item">
              <span class="metric-label">Storage Used</span>
              <span class="metric-value">{{ dashboard.storage_used_gb }} GB</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">Tenant Growth</span>
              <span class="metric-value green">{{ dashboard.tenant_growth }}%</span>
            </div>
            <div class="metric-item">
              <span class="metric-label">Trial Conversion</span>
              <span class="metric-value green">{{ dashboard.trial_conversion_rate }}%</span>
            </div>
          </div>
        </div>
      </div>
    </template>
    <div v-else class="error-state">Failed to load dashboard data. Is the backend running?</div>
  </div>
</template>

<style scoped>
.stats-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
.stat-card { display: flex; align-items: center; gap: 1rem; padding: 1.25rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-lg); cursor: pointer; transition: border-color 0.15s; }
.stat-card:hover { border-color: var(--indigo); }
.stat-icon { width: 48px; height: 48px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stat-info { display: flex; flex-direction: column; }
.stat-value { font-size: 1.3rem; font-weight: 700; color: var(--text-primary); line-height: 1.2; }
.stat-label { font-size: 0.7rem; color: var(--text-muted); font-weight: 500; }
.dashboard-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
.dashboard-card { background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 1.25rem; }
.card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; }
.card-title { font-size: 0.85rem; font-weight: 700; color: var(--text-primary); margin: 0; }
.card-link { font-size: 0.75rem; color: var(--indigo-light); text-decoration: none; }
.activity-list { display: flex; flex-direction: column; gap: 0.5rem; }
.activity-item { display: flex; align-items: flex-start; gap: 0.75rem; padding: 0.5rem; border-radius: var(--radius-sm); }
.activity-item:hover { background: rgba(255,255,255,0.02); }
.activity-dot { width: 8px; height: 8px; border-radius: 50%; margin-top: 5px; flex-shrink: 0; }
.activity-dot.info { background: var(--indigo); }
.activity-dot.notice { background: var(--amber); }
.activity-dot.warning { background: #f59e0b; }
.activity-dot.error { background: var(--coral); }
.activity-dot.critical { background: #dc2626; }
.activity-content { flex: 1; min-width: 0; }
.activity-title { display: block; font-size: 0.8rem; font-weight: 600; color: var(--text-primary); }
.activity-desc { display: block; font-size: 0.7rem; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.activity-time { font-size: 0.65rem; color: var(--text-muted); white-space: nowrap; }
.metrics-list { display: flex; flex-direction: column; gap: 0.75rem; }
.metric-item { display: flex; align-items: center; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color); }
.metric-item:last-child { border-bottom: none; }
.metric-label { font-size: 0.8rem; color: var(--text-secondary); }
.metric-value { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); }
.metric-value.green { color: var(--green); }
.loading-state, .error-state { display: flex; align-items: center; justify-content: center; min-height: 300px; color: var(--text-muted); font-size: 0.9rem; }
@media (max-width: 900px) { .dashboard-grid { grid-template-columns: 1fr; } }
</style>
