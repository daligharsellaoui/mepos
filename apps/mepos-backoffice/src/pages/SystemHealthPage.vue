<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'

const health = ref(null)
const loading = ref(true)

onMounted(async () => {
  try {
    const { data } = await api.getSystemHealth()
    health.value = data.data
  } catch (e) { console.error(e) }
  loading.value = false
})

const services = [
  { key: 'database', label: 'Database', type: 'db' },
  { key: 'api', label: 'API Server', type: 'api' },
  { key: 'storage', label: 'Storage', type: 'storage' },
  { key: 'redis', label: 'Redis', type: 'redis' },
  { key: 'websocket', label: 'WebSocket', type: 'ws' },
  { key: 'workers', label: 'Workers', type: 'workers' },
  { key: 'queues', label: 'Queues', type: 'queues' },
  { key: 'notifications', label: 'Notifications', type: 'notif' },
  { key: 'cron_jobs', label: 'Cron Jobs', type: 'cron' },
  { key: 'background_jobs', label: 'Background Jobs', type: 'bg' },
]
</script>

<template>
  <div>
    <div v-if="loading" class="loading-state">Loading...</div>
    <template v-else-if="health">
      <div class="health-grid">
        <div v-for="s in services" :key="s.key" class="health-card">
          <div class="health-status" :class="health[s.key]?.status || 'unknown'">
            <span class="health-dot" />
            <span class="health-label">{{ health[s.key]?.status || 'unknown' }}</span>
          </div>
          <h3 class="health-name">{{ s.label }}</h3>
          <div v-if="health[s.key]?.latency_ms !== undefined" class="health-metric">
            <span class="metric-label">Latency</span>
            <span class="metric-value">{{ health[s.key].latency_ms }}ms</span>
          </div>
          <div v-if="health[s.key]?.connections !== undefined" class="health-metric">
            <span class="metric-label">Connections</span>
            <span class="metric-value">{{ health[s.key].connections }}</span>
          </div>
          <div v-if="health[s.key]?.uptime !== undefined" class="health-metric">
            <span class="metric-label">Uptime</span>
            <span class="metric-value">{{ Math.floor(health[s.key].uptime / 3600) }}h</span>
          </div>
          <div v-if="health[s.key]?.used_gb !== undefined" class="health-metric">
            <span class="metric-label">Used</span>
            <span class="metric-value">{{ health[s.key].used_gb }}GB / {{ health[s.key].total_gb }}GB</span>
          </div>
          <div v-if="health[s.key]?.sent_today !== undefined" class="health-metric">
            <span class="metric-label">Sent Today</span>
            <span class="metric-value">{{ health[s.key].sent_today }}</span>
          </div>
          <div v-if="health[s.key]?.active !== undefined" class="health-metric">
            <span class="metric-label">Active</span>
            <span class="metric-value">{{ health[s.key].active }}</span>
          </div>
        </div>
      </div>
      <div class="health-summary">
        <div class="summary-item"><span>Connected Agents</span><strong>{{ health.connected_agents }}</strong></div>
        <div class="summary-item"><span>Connected POS</span><strong>{{ health.connected_pos }}</strong></div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.health-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.health-card { padding: 1rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); }
.health-status { display: flex; align-items: center; gap: 0.35rem; margin-bottom: 0.5rem; }
.health-dot { width: 8px; height: 8px; border-radius: 50%; }
.health-status.healthy .health-dot { background: var(--green); }
.health-status.degraded .health-dot { background: var(--amber); }
.health-status.unhealthy .health-dot { background: var(--coral); }
.health-status.unknown .health-dot { background: var(--text-muted); }
.health-label { font-size: 0.65rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; }
.health-status.healthy .health-label { color: var(--green); }
.health-status.degraded .health-label { color: var(--amber); }
.health-status.unhealthy .health-label { color: var(--coral); }
.health-name { font-size: 0.9rem; font-weight: 600; color: var(--text-primary); margin: 0 0 0.5rem; }
.health-metric { display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-secondary); padding: 0.2rem 0; }
.health-summary { display: flex; gap: 1rem; }
.summary-item { display: flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); font-size: 0.8rem; color: var(--text-secondary); }
.loading-state { display: flex; align-items: center; justify-content: center; min-height: 300px; color: var(--text-muted); }
</style>
