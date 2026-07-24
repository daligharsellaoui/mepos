<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { formatCurrency } from '@mepos/utils'

const analytics = ref(null)
const loading = ref(true)

onMounted(async () => {
  try {
    const { data } = await api.getAnalytics()
    analytics.value = data.data
  } catch (e) { console.error(e) }
  loading.value = false
})
</script>

<template>
  <div>
    <div v-if="loading" class="loading-state">Loading...</div>
    <template v-else-if="analytics">
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon" style="background: rgba(99,102,241,0.1);color:var(--indigo)">T</div><div class="stat-info"><span class="stat-value">{{ analytics.active_tenants }}</span><span class="stat-label">Active Tenants</span></div></div>
        <div class="stat-card"><div class="stat-icon" style="background: rgba(16,185,129,0.1);color:var(--green)">$</div><div class="stat-info"><span class="stat-value">{{ formatCurrency(analytics.mrr) }}</span><span class="stat-label">MRR</span></div></div>
        <div class="stat-card"><div class="stat-icon" style="background: rgba(99,102,241,0.1);color:var(--indigo-light)">$</div><div class="stat-info"><span class="stat-value">{{ formatCurrency(analytics.arr) }}</span><span class="stat-label">ARR</span></div></div>
        <div class="stat-card"><div class="stat-icon" style="background: rgba(245,158,11,0.1);color:var(--amber)">%</div><div class="stat-info"><span class="stat-value">{{ analytics.trial_conversion_rate }}%</span><span class="stat-label">Trial Conversion</span></div></div>
        <div class="stat-card"><div class="stat-icon" style="background: rgba(16,185,129,0.1);color:var(--green)">U</div><div class="stat-info"><span class="stat-value">{{ analytics.active_users_total }}</span><span class="stat-label">Active Users</span></div></div>
        <div class="stat-card"><div class="stat-icon" style="background: rgba(99,102,241,0.1);color:var(--indigo-light)">D</div><div class="stat-info"><span class="stat-value">{{ analytics.storage_used_gb }} GB</span><span class="stat-label">Storage</span></div></div>
        <div class="stat-card"><div class="stat-icon" style="background: rgba(16,185,129,0.1);color:var(--green)">A</div><div class="stat-info"><span class="stat-value">{{ analytics.connected_agents }}</span><span class="stat-label">Connected Agents</span></div></div>
        <div class="stat-card"><div class="stat-icon" style="background: rgba(99,102,241,0.1);color:var(--indigo)">G</div><div class="stat-info"><span class="stat-value">{{ analytics.growth_percent }}%</span><span class="stat-label">Growth</span></div></div>
      </div>
      <div class="analytics-grid">
        <div class="analytics-card">
          <h4 class="card-title">Revenue by Plan</h4>
          <div v-if="Object.keys(analytics.revenue_by_plan).length" class="revenue-list">
            <div v-for="(amount, plan) in analytics.revenue_by_plan" :key="plan" class="revenue-item">
              <span class="revenue-plan">{{ plan }}</span>
              <span class="revenue-amount">{{ formatCurrency(amount) }}</span>
            </div>
          </div>
          <div v-else class="no-data">No revenue data</div>
        </div>
        <div class="analytics-card">
          <h4 class="card-title">Most Used Modules</h4>
          <div class="module-list">
            <div v-for="(m, i) in analytics.most_used_modules" :key="m" class="module-item">
              <span class="module-rank">{{ i + 1 }}</span>
              <span class="module-name">{{ m }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.stats-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 0.75rem; margin-bottom: 1.5rem; }
.stat-card { display: flex; align-items: center; gap: 0.75rem; padding: 1rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); }
.stat-icon { width: 40px; height: 40px; border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1rem; flex-shrink: 0; }
.stat-info { display: flex; flex-direction: column; }
.stat-value { font-size: 1.1rem; font-weight: 700; color: var(--text-primary); }
.stat-label { font-size: 0.65rem; color: var(--text-muted); }
.analytics-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.analytics-card { background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 1.25rem; }
.card-title { font-size: 0.85rem; font-weight: 700; color: var(--text-primary); margin: 0 0 1rem; }
.revenue-list, .module-list { display: flex; flex-direction: column; gap: 0.5rem; }
.revenue-item, .module-item { display: flex; align-items: center; justify-content: space-between; padding: 0.4rem 0; border-bottom: 1px solid rgba(255,255,255,0.03); }
.revenue-item:last-child, .module-item:last-child { border-bottom: none; }
.revenue-plan, .module-name { font-size: 0.8rem; color: var(--text-secondary); }
.revenue-amount { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); }
.module-rank { width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; background: rgba(99,102,241,0.1); border-radius: 4px; font-size: 0.7rem; font-weight: 600; color: var(--indigo-light); margin-right: 0.5rem; }
.loading-state { display: flex; align-items: center; justify-content: center; min-height: 300px; color: var(--text-muted); }
.no-data { font-size: 0.8rem; color: var(--text-muted); text-align: center; padding: 1rem; }
</style>
