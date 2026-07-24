<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'

const plans = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    const { data } = await api.getPlans()
    plans.value = data.data
  } catch (e) { console.error(e) }
  loading.value = false
})
</script>

<template>
  <div>
    <div v-if="loading" class="loading-state">Loading...</div>
    <div v-else class="plans-grid">
      <div v-for="plan in plans" :key="plan.id" class="plan-card">
        <div class="plan-header">
          <h3 class="plan-name">{{ plan.name }}</h3>
          <span class="plan-tier">{{ plan.tier }}</span>
        </div>
        <div class="plan-price">
          <span class="plan-amount">{{ plan.price_monthly }}</span>
          <span class="plan-currency">TND / mo</span>
        </div>
        <div class="plan-features">
          <div class="plan-feature"><span>Users</span><span>{{ plan.max_users }}</span></div>
          <div class="plan-feature"><span>Warehouses</span><span>{{ plan.max_warehouses }}</span></div>
          <div class="plan-feature"><span>Agents</span><span>{{ plan.max_agents }}</span></div>
          <div class="plan-feature"><span>Storage</span><span>{{ plan.storage_gb }} GB</span></div>
          <div class="plan-feature"><span>AI Credits</span><span>{{ plan.ai_credits }}</span></div>
          <div class="plan-feature"><span>POS</span><span>{{ plan.pos_enabled ? 'Yes' : 'No' }}</span></div>
          <div class="plan-feature"><span>Support</span><span>{{ plan.support_level }}</span></div>
        </div>
        <div class="plan-modules">
          <span v-for="m in plan.modules" :key="m" class="module-tag">{{ m }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.plans-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem; }
.plan-card { background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 1.25rem; }
.plan-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem; }
.plan-name { font-size: 1.1rem; font-weight: 700; color: var(--text-primary); margin: 0; }
.plan-tier { font-size: 0.65rem; font-weight: 600; padding: 0.15rem 0.4rem; background: rgba(99,102,241,0.15); color: var(--indigo-light); border-radius: 4px; text-transform: uppercase; }
.plan-price { margin-bottom: 1rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--border-color); }
.plan-amount { font-size: 2rem; font-weight: 800; color: var(--text-primary); }
.plan-currency { font-size: 0.8rem; color: var(--text-muted); margin-left: 0.25rem; }
.plan-features { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 1rem; }
.plan-feature { display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--text-secondary); }
.plan-modules { display: flex; flex-wrap: wrap; gap: 0.25rem; }
.module-tag { font-size: 0.65rem; padding: 0.15rem 0.4rem; background: rgba(255,255,255,0.05); border-radius: 4px; color: var(--text-muted); }
.loading-state { display: flex; align-items: center; justify-content: center; min-height: 200px; color: var(--text-muted); }
</style>
