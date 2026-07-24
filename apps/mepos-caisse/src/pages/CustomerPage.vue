<script setup>
import { ref, computed, onMounted } from 'vue'
import { posApi } from '../services/api'
import { MepsInput as Input } from '@mepos/ui'

const customers = ref([])
const searchQuery = ref('')
const selectedCustomer = ref(null)
const loading = ref(true)
const error = ref(null)

onMounted(async () => {
  await fetchCustomers()
  loading.value = false
})

async function fetchCustomers(search) {
  try {
    const res = await posApi.getCustomers(search)
    if (res.status === 'success') customers.value = res.data
    error.value = null
  } catch (err) {
    console.error('CustomerPage fetch error:', err)
    error.value = 'Impossible de charger les clients. Vérifiez votre connexion.'
  }
}

const totalRevenue = computed(() => customers.value.reduce((s, c) => s + Number(c.total_spent || 0), 0))
const totalVisits = computed(() => customers.value.reduce((s, c) => s + Number(c.total_visits || 0), 0))

function onSearch() {
  fetchCustomers(searchQuery.value || undefined)
}

function formatPrice(price) {
  return Number(price).toFixed(3).replace('.', ',') + ' TND'
}
</script>

<template>
  <div>
    <div class="view-title-section"><h1 class="view-title">Clients</h1></div>
    <div v-if="error" class="alert-banner alert-banner-danger" style="margin-bottom: 1rem;">
      {{ error }}
    </div>
    <div class="metrics-grid">
      <div class="metric-card"><div class="metric-title">Total clients</div><div class="metric-value">{{ customers.length }}</div></div>
      <div class="metric-card"><div class="metric-title">Visites totales</div><div class="metric-value">{{ totalVisits }}</div></div>
      <div class="metric-card"><div class="metric-title">Revenu total</div><div class="metric-value">{{ formatPrice(totalRevenue) }}</div></div>
      <div class="metric-card"><div class="metric-title">Moyen par client</div><div class="metric-value">{{ customers.length ? formatPrice(totalRevenue / customers.length) : '0,000 TND' }}</div></div>
    </div>
    <div class="table-search-bar">
      <Input v-model="searchQuery" type="text" placeholder="Rechercher par nom, téléphone ou email..." @input="onSearch" />
    </div>
    <div class="table-wrapper">
      <table class="mepos-table">
        <thead>
          <tr><th>Client</th><th>Contact</th><th>Visites</th><th>Total dépensé</th><th></th></tr>
        </thead>
        <tbody>
          <tr v-for="c in customers" :key="c.id" :class="['customer-row', { selected: selectedCustomer?.id === c.id }]" @click="selectedCustomer = c">
            <td>
              <div class="customer-name-cell">
                <div class="customer-avatar">{{ c.name.charAt(0) }}</div>
                <span class="customer-name">{{ c.name }}</span>
              </div>
            </td>
            <td>
              <div class="customer-contact">
                <span>{{ c.phone || '-' }}</span>
                <span class="customer-email">{{ c.email || '-' }}</span>
              </div>
            </td>
            <td class="cell-num">{{ c.total_visits || 0 }}</td>
            <td class="cell-cost">{{ formatPrice(c.total_spent || 0) }}</td>
            <td class="cell-actions"><button class="touch-btn touch-btn-sm touch-btn-secondary">Fiche</button></td>
          </tr>
          <tr v-if="customers.length === 0">
            <td colspan="5">
              <div class="empty-state" style="padding: 2rem;">
                <div class="empty-state-icon">🔍</div>
                <div class="empty-state-title">Aucun client trouvé</div>
                <div class="empty-state-desc">Modifiez votre recherche.</div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.customer-name-cell { display: flex; align-items: center; gap: 0.65rem; }
.customer-avatar { width: 34px; height: 34px; border-radius: 50%; background: var(--indigo); color: white; display: flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 700; flex-shrink: 0; }
.customer-name { font-weight: 600; color: var(--text-primary); }
.customer-contact { display: flex; flex-direction: column; gap: 0.1rem; font-size: 0.85rem; }
.customer-email { font-size: 0.75rem; color: var(--text-muted); }
.customer-row { cursor: pointer; transition: background 0.12s; }
.customer-row:hover td { background: rgba(99, 102, 241, 0.02); }
.customer-row.selected td { background: rgba(99, 102, 241, 0.04); }
</style>
