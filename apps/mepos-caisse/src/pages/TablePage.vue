<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { posApi } from '../services/api'

const zones = ref([])
const tables = ref([])
const activeZone = ref('')
const loading = ref(true)
const toggling = ref(null) // table id being toggled
const error = ref(null)
let pollInterval = null

const filteredTables = computed(() => tables.value.filter(t => t.zone === activeZone.value))

const stats = computed(() => {
  const zoneTables = tables.value.filter(t => t.zone === activeZone.value)
  return {
    total: zoneTables.length,
    occupied: zoneTables.filter(t => t.status === 'occupied').length,
    free: zoneTables.filter(t => t.status === 'free').length,
    reserved: zoneTables.filter(t => t.status === 'reserved').length,
  }
})

onMounted(async () => {
  await fetchData()
  pollInterval = setInterval(fetchData, 30000)
})

onUnmounted(() => {
  if (pollInterval) clearInterval(pollInterval)
})

async function fetchData() {
  try {
    const [zoneRes, tableRes] = await Promise.all([posApi.getZones(), posApi.getTables()])
    if (zoneRes.status === 'success') {
      zones.value = zoneRes.data
      if (zoneRes.data.length > 0 && !activeZone.value) activeZone.value = zoneRes.data[0]
      if (activeZone.value && !zoneRes.data.includes(activeZone.value)) activeZone.value = zoneRes.data[0]
    }
    if (tableRes.status === 'success') tables.value = tableRes.data
    error.value = null
  } catch (err) {
    console.error('TablePage fetch error:', err)
    error.value = 'Impossible de charger les tables. Vérifiez votre connexion.'
  } finally {
    loading.value = false
  }
}

async function toggleTableStatus(table) {
  if (toggling.value) return
  toggling.value = table.id
  try {
    const newStatus = table.status === 'free' ? 'occupied' : 'free'
    await posApi.updateTableStatus(table.id, newStatus)
    await fetchData()
  } catch (err) {
    console.error('TablePage toggle error:', err)
  } finally {
    toggling.value = null
  }
}

function statusLabel(table) {
  return { free: 'Libre', occupied: 'Occupée', reserved: 'Réservée' }[table.status] || table.status
}

function formatPrice(price) {
  return Number(price).toFixed(3).replace('.', ',') + ' TND'
}
</script>

<template>
  <div>
    <div class="view-title-section">
      <h1 class="view-title">Tables</h1>
      <button class="refresh-btn" @click="fetchData" :class="{ refreshing: loading }" title="Actualiser">↻</button>
    </div>
    <div v-if="error" class="alert-banner alert-banner-danger" style="margin-bottom: 1rem;">
      {{ error }}
    </div>
    <div class="table-stats">
      <div class="table-stat"><span class="table-stat-value">{{ stats.total }}</span><span class="table-stat-label">Total</span></div>
      <div class="table-stat table-stat-free"><span class="table-stat-value">{{ stats.free }}</span><span class="table-stat-label">Libres</span></div>
      <div class="table-stat table-stat-occupied"><span class="table-stat-value">{{ stats.occupied }}</span><span class="table-stat-label">Occupées</span></div>
      <div class="table-stat table-stat-reserved"><span class="table-stat-value">{{ stats.reserved }}</span><span class="table-stat-label">Réservées</span></div>
    </div>
    <div class="dept-filter-section">
      <button v-for="zone in zones" :key="zone"
        :class="['dept-pill', { active: activeZone === zone }]" @click="activeZone = zone">{{ zone }}</button>
    </div>
    <div class="tables-grid">
      <div v-for="table in filteredTables" :key="table.id" :class="['table-card', `table-${table.status}`]">
        <div class="table-card-header">
          <span class="table-number">Table {{ table.number }}</span>
          <span :class="['table-status-badge', `badge-${table.status === 'free' ? 'success' : table.status === 'occupied' ? 'danger' : 'warn'}`]">{{ statusLabel(table) }}</span>
        </div>
        <div class="table-card-body">
          <div class="table-capacity">👤 ×{{ table.capacity }}</div>
          <div v-if="table.status === 'free'" class="table-empty-hint">Prête à servir</div>
        </div>
        <div class="table-card-actions">
          <button :class="['touch-btn touch-btn-sm', table.status !== 'free' ? 'touch-btn-danger' : '']" style="width: 100%;"
            :disabled="toggling === table.id"
            @click="toggleTableStatus(table)">
            <span v-if="toggling === table.id" class="spinner" style="display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%;" />
            <span v-else>{{ table.status === 'free' ? 'Occuper' : 'Libérer' }}</span>
          </button>
        </div>
      </div>
      <div v-if="!loading && filteredTables.length === 0" class="empty-state" style="grid-column: 1 / -1;">
        <div class="empty-state-icon">📋</div>
        <div class="empty-state-title">Aucune table</div>
        <div class="empty-state-desc">Aucune table dans cette zone.</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.table-stats { display: flex; gap: 0.75rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
.table-stat { flex: 1; min-width: 100px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 1rem; display: flex; flex-direction: column; gap: 0.25rem; text-align: center; }
.table-stat-value { font-size: 1.5rem; font-weight: 800; color: var(--text-primary); }
.table-stat-label { font-size: 0.7rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; }
.table-stat-free .table-stat-value { color: var(--emerald); }
.table-stat-occupied .table-stat-value { color: var(--coral); }
.table-stat-reserved .table-stat-value { color: var(--amber); }
.tables-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1rem; }
.table-card { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden; transition: all 0.2s ease; }
.table-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-elevated); }
.table-free { border-left: 3px solid var(--emerald); }
.table-occupied { border-left: 3px solid var(--coral); }
.table-reserved { border-left: 3px solid var(--amber); }
.table-card-header { display: flex; justify-content: space-between; align-items: center; padding: 0.85rem 1rem; border-bottom: 1px solid var(--border-color); }
.table-number { font-size: 1rem; font-weight: 700; color: var(--text-primary); }
.table-card-body { padding: 1rem; display: flex; flex-direction: column; gap: 0.5rem; }
.table-capacity { font-size: 0.85rem; color: var(--text-secondary); font-weight: 500; }
.table-empty-hint { font-size: 0.8rem; color: var(--text-muted); font-style: italic; }
.table-card-actions { padding: 0 1rem 1rem; }
.refresh-btn { background: none; border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 0.3rem 0.6rem; cursor: pointer; font-size: 1.1rem; line-height: 1; color: var(--text-secondary); transition: all 0.15s ease; }
.refresh-btn:hover { background: var(--bg-elevated); color: var(--text-primary); }
.refresh-btn.refreshing { animation: spin 0.8s linear infinite; }
@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
@media (max-width: 600px) { .tables-grid { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); } .table-stats { gap: 0.5rem; } .table-stat { padding: 0.75rem; } }
</style>
