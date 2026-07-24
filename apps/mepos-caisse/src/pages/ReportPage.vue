<script setup>
import { ref, onMounted } from 'vue'
import { posApi } from '../services/api'

const activePeriod = ref('today')
const periods = [
  { id: 'today', label: "Aujourd'hui" },
  { id: 'week', label: 'Cette semaine' },
  { id: 'month', label: 'Ce mois' },
]
const summary = ref({ total_sales: 0, cash_total: 0, card_total: 0, mobile_total: 0, transaction_count: 0 })
const error = ref(null)

onMounted(async () => {
  await fetchSummary()
})

async function fetchSummary() {
  try {
    const res = await posApi.getRegisterSummary()
    if (res.status === 'success') summary.value = res.data
    error.value = null
  } catch (err) {
    console.error('ReportPage fetch error:', err)
    error.value = 'Impossible de charger les rapports. Vérifiez votre connexion.'
  }
}

function formatPrice(price) {
  return Number(price).toFixed(3).replace('.', ',') + ' TND'
}
</script>

<template>
  <div>
    <div class="view-title-section"><h1 class="view-title">Rapports</h1></div>
    <div v-if="error" class="alert-banner alert-banner-danger" style="margin-bottom: 1rem;">
      {{ error }}
    </div>
    <div class="dept-filter-section">
      <button v-for="p in periods" :key="p.id" :class="['dept-pill', { active: activePeriod === p.id }]" @click="activePeriod = p.id">{{ p.label }}</button>
    </div>
    <div class="metrics-grid">
      <div class="metric-card"><div class="metric-title">Chiffre d'affaires</div><div class="metric-value" style="color: var(--indigo-light);">{{ formatPrice(summary.total_sales) }}</div></div>
      <div class="metric-card"><div class="metric-title">Transactions</div><div class="metric-value">{{ summary.transaction_count || 0 }}</div></div>
      <div class="metric-card"><div class="metric-title">Espèces</div><div class="metric-value" style="color: var(--emerald);">{{ formatPrice(summary.cash_total) }}</div></div>
      <div class="metric-card"><div class="metric-title">Carte + Mobile</div><div class="metric-value" style="color: var(--blue);">{{ formatPrice(Number(summary.card_total || 0) + Number(summary.mobile_total || 0)) }}</div></div>
    </div>
  </div>
</template>
