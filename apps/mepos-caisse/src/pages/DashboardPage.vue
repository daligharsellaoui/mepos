<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { posApi } from '../services/api.js'

const metrics = ref([
  { label: "Chiffre d'affaires", value: '...', desc: "Aujourd'hui" },
  { label: 'Commandes', value: '...', desc: 'Total du jour' },
  { label: 'Clients servis', value: '...', desc: "Aujourd'hui" },
  { label: 'Tables occupées', value: '.../...', desc: 'Taux: ...' },
])
const loading = ref(true)
const error = ref(null)
let interval = null

async function fetchMetrics() {
  try {
    const today = new Date().toISOString().slice(0, 10)

    const [ordersRes, tablesRes, paymentsRes] = await Promise.all([
      posApi.getOrders(),
      posApi.getTables(),
      posApi.getPayments(),
    ])

    const orders = ordersRes.data || []
    const tables = tablesRes.data || []
    const payments = paymentsRes.data || []

    // Orders today
    const todayOrders = orders.filter(o =>
      o.created_at && o.created_at.slice(0, 10) === today
    )
    const totalOrders = todayOrders.length

    // Revenue today
    const todayPayments = payments.filter(p =>
      p.created_at && p.created_at.slice(0, 10) === today && p.status === 'completed'
    )
    const totalRevenue = todayPayments.reduce((sum, p) => sum + (p.amount || 0), 0)

    // Tables
    const totalTables = tables.length
    const occupiedTables = tables.filter(t => t.status === 'occupied').length

    // Customers served (unique orders with items)
    const servedCustomers = todayOrders.filter(o => o.status === 'paid' || o.status === 'completed').length

    metrics.value = [
      { label: "Chiffre d'affaires", value: `${totalRevenue.toLocaleString()} TND`, desc: "Aujourd'hui" },
      { label: 'Commandes', value: String(totalOrders), desc: 'Total du jour' },
      { label: 'Clients servis', value: String(servedCustomers), desc: "Aujourd'hui" },
      { label: 'Tables occupées', value: `${occupiedTables}/${totalTables}`, desc: `Taux: ${totalTables ? Math.round(occupiedTables / totalTables * 100) : 0}%` },
    ]
    error.value = null
  } catch (err) {
    console.error('Dashboard fetch error:', err)
    error.value = 'Impossible de charger les données'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchMetrics()
  interval = setInterval(fetchMetrics, 30000)
})

onUnmounted(() => {
  if (interval) clearInterval(interval)
})
</script>

<template>
  <div>
    <div class="view-title-section">
      <h1 class="view-title">Tableau de Bord</h1>
      <span v-if="loading" class="spinner" style="width: 20px; height: 20px;" />
    </div>

    <div v-if="error" class="alert-banner alert-banner-danger" style="margin-bottom: 1rem;">
      {{ error }}
    </div>

    <div class="metrics-grid">
      <div
        v-for="m in metrics"
        :key="m.label"
        class="metric-card"
        :class="{ 'skeleton': loading }"
      >
        <div class="metric-title">{{ m.label }}</div>
        <div class="metric-value">{{ loading ? '...' : m.value }}</div>
        <div class="metric-desc">{{ loading ? 'Chargement...' : m.desc }}</div>
      </div>
    </div>

    <div class="glass-panel" style="padding: 2rem; text-align: center;">
      <div style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;">📊</div>
      <h3 style="color: var(--text-secondary); margin-bottom: 0.5rem;">Tableau de Bord POS</h3>
      <p style="color: var(--text-muted);">
        Les graphiques et analyses en temps réel apparaîtront ici une fois les données disponibles.
      </p>
    </div>
  </div>
</template>
