<script setup>
import { ref, computed, watch } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useAppStore } from '../stores/app'
import { MepsTable, MepsBadge, MepsIcon, MepsInput as Input } from '@mepos/ui'
import InventoryHistoryModal from '../components/base/InventoryHistoryModal.vue'
import StockAdjustModal from '../components/base/StockAdjustModal.vue'
import StockTransferModal from '../components/base/StockTransferModal.vue'

const auth = useAuthStore()
const app = useAppStore()

const isAdmin = computed(() => auth.isAdmin)
const isCook = computed(() => auth.isCook)

const search = ref('')

const showHistoryModal = ref(false)
const showAdjustModal = ref(false)
const showTransferModal = ref(false)
const selectedStock = ref(null)

function openHistory(stock) {
  selectedStock.value = stock
  showHistoryModal.value = true
}

function openAdjust(stock) {
  selectedStock.value = stock
  showAdjustModal.value = true
}

function openTransfer(stock) {
  selectedStock.value = stock
  showTransferModal.value = true
}

function onModalSaved() {
  app.fetchData(auth.user)
}

function findKitchenDept() {
  return app.departments.find(d =>
    d.name.toLowerCase().includes('cuisine') ||
    d.name.toLowerCase().includes('kitchen')
  ) || app.departments.find(d => d.stock_type === 'isolated' && d.id !== 1) || app.departments[0]
}

const kitchenDept = computed(() => findKitchenDept())
const kitchenId = computed(() => kitchenDept.value ? kitchenDept.value.id : 2)

const defaultDeptId = computed(() => isCook.value ? kitchenId.value : 0)
const selectedDept = ref(defaultDeptId.value)

watch(() => app.departments, () => {
  if (isCook.value && kitchenDept.value) {
    selectedDept.value = kitchenDept.value.id
  }
}, { immediate: true })

const filteredStocks = computed(() =>
  app.stocks.filter(stock => {
    if (isCook.value) return stock.department_id === kitchenId.value
    if (selectedDept.value === 0) return true
    return stock.department_id === selectedDept.value
  })
)

const searchedStocks = computed(() => {
  if (!search.value) return filteredStocks.value
  const q = search.value.toLowerCase()
  return filteredStocks.value.filter(s =>
    s.ingredient_name?.toLowerCase().includes(q) ||
    s.department_name?.toLowerCase().includes(q)
  )
})

const stockPage = ref(1)
const stockPerPage = ref(10)

watch([filteredStocks, selectedDept], () => { stockPage.value = 1 })
watch(search, () => { stockPage.value = 1 })

function formatQuantity(stock) {
  if (stock.conversion_factor && parseFloat(stock.conversion_factor) > 1) {
    return `${(parseFloat(stock.quantity) / parseFloat(stock.conversion_factor)).toFixed(2)} ${stock.purchase_unit}`
  }
  return `${parseFloat(stock.quantity).toFixed(2)} ${stock.unit}`
}

function formatThreshold(stock) {
  if (stock.conversion_factor && parseFloat(stock.conversion_factor) > 1) {
    return `${(parseFloat(stock.alert_threshold) / parseFloat(stock.conversion_factor)).toFixed(2)} ${stock.purchase_unit}`
  }
  return `${parseFloat(stock.alert_threshold).toFixed(2)} ${stock.unit}`
}

function isCritical(stock) {
  return parseFloat(stock.quantity) <= parseFloat(stock.alert_threshold)
}

const columns = computed(() => {
  const cols = [
    { key: 'ingredient_name', label: 'Ingrédient' },
    { key: 'department_name', label: 'Dépôt / Zone' },
    { key: 'stock_type', label: 'Politique', width: '100px' },
    { key: 'quantity', label: 'Quantité Disponible', width: '130px', align: 'right' },
    { key: 'threshold', label: "Seuil d'Alerte", width: '130px', align: 'right' },
    { key: 'status', label: 'Statut', width: '100px' },
    { key: 'price', label: "Prix d'Achat", width: '120px', align: 'right' },
    { key: 'value', label: 'Valeur Estimée', width: '120px', align: 'right' },
  ]
  if (isAdmin.value) {
    cols.push({ key: 'actions', label: 'Actions', width: '130px' })
  }
  return cols
})
</script>

<template>
  <div>
    <div class="view-title-section">
      <div>
        <h1 class="view-title">
          📦 État des Stocks
        </h1>
        <p style="color: var(--text-secondary); margin-top: 0.25rem;">
          Suivi des quantités d'ingrédients disponibles en temps réel.
        </p>
      </div>
      <div style="display: flex; gap: 0.5rem; align-items: center;">
        <button
          v-if="isAdmin"
          class="touch-btn"
          @click="showAdjustModal = true; selectedStock = null"
        >
          + Nouvel Ajustement
        </button>
      </div>
    </div>

    <div
      v-if="!isCook"
      class="dept-filter-section"
    >
      <div
        :class="['dept-pill', { active: selectedDept === 0 }]"
        @click="selectedDept = 0"
      >
        Tous les Dépôts
      </div>
      <div
        v-for="dept in app.departments"
        :key="dept.id"
        :class="['dept-pill', { active: selectedDept === dept.id }]"
        @click="selectedDept = dept.id"
      >
        {{ dept.name }} ({{ dept.stock_type === 'inherited' ? 'Hérité' : 'Isolé' }})
      </div>
    </div>

    <div
      v-if="isCook"
      style="margin-bottom: 1rem;"
    >
      <MepsBadge variant="success" style="font-size: 0.9rem; padding: 0.5rem 1rem;">
        Zone Cuisine Centrale Uniquement
      </MepsBadge>
    </div>

    <div class="glass-panel" style="overflow: hidden;">
      <div style="padding: 0.75rem 1rem; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; gap: 1rem;">
        <Input
          v-model="search"
          placeholder="Rechercher un ingrédient ou un dépôt..."
          style="width: 100%; max-width: 320px;"
        />
        <span v-if="searchedStocks.length" style="font-size: 0.8rem; color: var(--text-muted); white-space: nowrap;">
          {{ searchedStocks.length }} résultat(s)
        </span>
      </div>

      <MepsTable
        v-if="searchedStocks.length"
        :columns="columns"
        :rows="searchedStocks"
        :paginated="true"
        :page-size="stockPerPage"
        hoverable
        dense
        @page-change="(p) => { stockPage = p }"
      >
        <template #cell-ingredient_name="{ row }">
          <strong style="color: var(--text-primary);">{{ row.ingredient_name }}</strong>
        </template>

        <template #cell-stock_type="{ row }">
          <MepsBadge :variant="row.stock_type === 'inherited' ? 'warn' : 'success'">
            {{ row.stock_type === 'inherited' ? 'Hérité' : 'Isolé' }}
          </MepsBadge>
        </template>

        <template #cell-quantity="{ row }">
          <span style="font-size: 1.05rem; font-weight: 600;">{{ formatQuantity(row) }}</span>
        </template>

        <template #cell-threshold="{ row }">
          <span style="color: var(--text-secondary);">{{ formatThreshold(row) }}</span>
        </template>

        <template #cell-status="{ row }">
          <MepsBadge :variant="isCritical(row) ? 'danger' : 'success'">
            {{ isCritical(row) ? 'Critique' : 'Normal' }}
          </MepsBadge>
        </template>

        <template #cell-price="{ row }">
          <span style="color: var(--text-secondary);">
            {{ isAdmin ? `${parseFloat(row.purchase_price_per_unit).toFixed(3)} TND / ${row.unit}` : '*** TND' }}
          </span>
        </template>

        <template #cell-value="{ row }">
          <span style="font-weight: 600; color: var(--blue);">
            {{ isAdmin ? `${(parseFloat(row.quantity) * parseFloat(row.purchase_price_per_unit)).toFixed(3)} TND` : '*** TND' }}
          </span>
        </template>

        <template #cell-actions="{ row }">
          <div style="display: flex; gap: 0.35rem; flex-wrap: nowrap;">
            <button class="touch-btn touch-btn-sm touch-btn-secondary" title="Historique" @click="openHistory(row)">
              <MepsIcon name="clock" :size="14" stroke-width="2.5" />
            </button>
            <button class="touch-btn touch-btn-sm touch-btn-secondary" title="Ajuster" @click="openAdjust(row)">
              <MepsIcon name="dollarSign" :size="14" stroke-width="2.5" />
            </button>
            <button class="touch-btn touch-btn-sm touch-btn-secondary" title="Transférer" @click="openTransfer(row)">
              <MepsIcon name="refreshCw" :size="14" stroke-width="2.5" />
            </button>
          </div>
        </template>
      </MepsTable>

      <div
        v-if="searchedStocks.length === 0"
        style="padding: 2rem; text-align: center; color: var(--text-secondary);"
      >
        Aucun ingrédient répertorié pour ce dépôt.
      </div>
    </div>
  </div>

  <InventoryHistoryModal
    :is-open="showHistoryModal"
    :ingredient="selectedStock ? { id: selectedStock.ingredient_id, name: selectedStock.ingredient_name } : null"
    @close="showHistoryModal = false"
  />

  <StockAdjustModal
    :is-open="showAdjustModal"
    :stock="selectedStock"
    :departments="app.departments"
    :ingredients="app.ingredients"
    @close="showAdjustModal = false; selectedStock = null"
    @saved="onModalSaved"
  />

  <StockTransferModal
    :is-open="showTransferModal"
    :stock="selectedStock"
    :departments="app.departments"
    @close="showTransferModal = false; selectedStock = null"
    @saved="onModalSaved"
  />
</template>
