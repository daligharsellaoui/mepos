<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'

const usage = ref([])
const totals = ref(null)
const loading = ref(true)

onMounted(async () => {
  try {
    const { data } = await api.getAiUsage({ limit: 50 })
    usage.value = data.data
    totals.value = data.totals
  } catch (e) { console.error(e) }
  loading.value = false
})
</script>

<template>
  <div>
    <div v-if="loading" class="loading-state">Loading...</div>
    <template v-else>
      <div v-if="totals" class="totals-bar">
        <div class="total-item"><span class="total-label">Total Tokens</span><span class="total-value">{{ totals.total_tokens.toLocaleString() }}</span></div>
        <div class="total-item"><span class="total-label">Total Credits</span><span class="total-value">{{ totals.total_credits.toLocaleString() }}</span></div>
        <div class="total-item"><span class="total-label">Total Requests</span><span class="total-value">{{ totals.total_requests.toLocaleString() }}</span></div>
        <div class="total-item"><span class="total-label">Estimated Cost</span><span class="total-value">{{ totals.total_cost.toFixed(2) }} TND</span></div>
      </div>
      <div class="table-container">
        <table class="data-table">
          <thead><tr><th>Tenant</th><th>Tokens</th><th>Credits</th><th>Requests</th><th>Avg Latency</th><th>Cost Est.</th><th>Models</th></tr></thead>
          <tbody>
            <tr v-for="a in usage" :key="a.tenant_id">
              <td class="cell-primary">{{ a.tenant_name }}</td>
              <td>{{ a.tokens_used.toLocaleString() }}</td>
              <td>{{ a.credits_used.toLocaleString() }}</td>
              <td>{{ a.requests_count.toLocaleString() }}</td>
              <td>{{ a.avg_latency_ms }}ms</td>
              <td>{{ a.cost_estimate.toFixed(2) }} TND</td>
              <td><span v-for="m in a.models_used" :key="m" class="model-tag">{{ m }}</span></td>
            </tr>
            <tr v-if="usage.length === 0"><td colspan="7" class="empty-cell">No AI usage data</td></tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<style scoped>
.totals-bar { display: flex; gap: 0.75rem; margin-bottom: 1rem; flex-wrap: wrap; }
.total-item { padding: 0.75rem 1rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); display: flex; flex-direction: column; }
.total-label { font-size: 0.65rem; color: var(--text-muted); text-transform: uppercase; }
.total-value { font-size: 1rem; font-weight: 700; color: var(--text-primary); }
.table-container { background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden; }
.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 0.65rem 0.75rem; font-size: 0.7rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; border-bottom: 1px solid var(--border-color); }
.data-table td { padding: 0.6rem 0.75rem; font-size: 0.8rem; color: var(--text-secondary); border-bottom: 1px solid rgba(255,255,255,0.03); }
.cell-primary { font-weight: 600; color: var(--text-primary); }
.model-tag { font-size: 0.65rem; padding: 0.1rem 0.35rem; background: rgba(99,102,241,0.1); color: var(--indigo-light); border-radius: 4px; margin-right: 0.25rem; }
.empty-cell { text-align: center; padding: 2rem !important; color: var(--text-muted); }
.loading-state { display: flex; align-items: center; justify-content: center; min-height: 200px; color: var(--text-muted); }
</style>
