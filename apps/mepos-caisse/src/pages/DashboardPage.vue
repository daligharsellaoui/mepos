<script setup>
import { ref, onMounted } from 'vue'

const metrics = ref([
  { label: "Chiffre d'affaires", value: '0,000 TND', desc: "Aujourd'hui" },
  { label: 'Commandes', value: '0', desc: 'Total du jour' },
  { label: 'Clients servis', value: '0', desc: 'Aujourd\'hui' },
  { label: 'Tables occupées', value: '0/0', desc: 'Taux: 0%' },
])
</script>

<template>
  <div>
    <div class="view-title-section">
      <h1 class="view-title">Tableau de Bord</h1>
    </div>

    <div class="metrics-grid">
      <div
        v-for="m in metrics"
        :key="m.label"
        class="metric-card"
      >
        <div class="metric-title">{{ m.label }}</div>
        <div class="metric-value">{{ m.value }}</div>
        <div class="metric-desc">{{ m.desc }}</div>
      </div>
    </div>

    <div class="glass-panel" style="padding: 2rem; text-align: center;">
      <div style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.3;">📊</div>
      <h3 style="color: var(--text-secondary); margin-bottom: 0.5rem;">Tableau de Bord POS</h3>
      <p style="color: var(--text-muted);">Les graphiques et analyses en temps réel apparaîtront ici.</p>
    </div>
  </div>
</template>
