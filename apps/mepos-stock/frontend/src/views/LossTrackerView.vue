<script setup>
import { ref, computed, watch } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useAppStore } from '../stores/app'
import { MepsModal as Modal, MepsConfirmDialog as ConfirmDialog, MepsTable, MepsBadge, MepsFormGroup as FormGroup, MepsInput as Input, MepsSelect as Select } from '@mepos/ui'

const auth = useAuthStore()
const app = useAppStore()

const isAdmin = computed(() => auth.isAdmin)
const isCook = computed(() => auth.isCook)

const search = ref('')

const isModalOpen = ref(false)

const lossPage = ref(1)
const lossPerPage = ref(10)

const filteredLosses = computed(() => {
  let list = app.losses
  if (search.value) {
    const q = search.value.toLowerCase()
    list = list.filter(l =>
      l.ingredient_name?.toLowerCase().includes(q) ||
      l.department_name?.toLowerCase().includes(q) ||
      l.reported_by_username?.toLowerCase().includes(q)
    )
  }
  return list
})

watch(() => app.losses.length, () => { lossPage.value = 1 })
watch(search, () => { lossPage.value = 1 })
const selectedDept = ref('')
const selectedIng = ref('')
const quantity = ref('')
const reason = ref('spoilage')
const errorMsg = ref(null)
const showLowStockConfirm = ref(false)
const lowStockQty = ref(0)
const lowStockAvailable = ref(0)

function findKitchenDept() {
  return app.departments.find(d =>
    d.name.toLowerCase().includes('cuisine') ||
    d.name.toLowerCase().includes('kitchen')
  ) || app.departments.find(d => d.stock_type === 'isolated' && d.id !== 1) || app.departments[0]
}

watch(() => app.departments, (depts) => {
  if (depts.length > 0 && isCook.value) {
    const kitchen = findKitchenDept()
    selectedDept.value = kitchen ? kitchen.id.toString() : ''
  }
}, { immediate: true })

function getReasonLabel(r) {
  switch (r) {
    case 'spoilage': return 'Périmé / Gâté'
    case 'theft': return 'Vol / Disparition'
    case 'preparation_error': return 'Erreur de Préparation'
    default: return r
  }
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleString('fr-TN', {
    day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit'
  })
}

async function handleSubmit() {
  errorMsg.value = null

  if (!selectedDept.value || !selectedIng.value || !quantity.value) {
    errorMsg.value = "Veuillez remplir tous les champs obligatoires."
    return
  }

  const qtyVal = parseFloat(quantity.value)
  if (isNaN(qtyVal) || qtyVal <= 0) {
    errorMsg.value = "La quantité doit être supérieure à 0."
    return
  }

  const stockRow = app.stocks.find(
    s => s.department_id === parseInt(selectedDept.value) && s.ingredient_id === parseInt(selectedIng.value)
  )
  const availableQty = stockRow ? parseFloat(stockRow.quantity) : 0

  if (qtyVal > availableQty) {
    lowStockQty.value = qtyVal
    lowStockAvailable.value = availableQty
    showLowStockConfirm.value = true
    return
  }

  await submitLoss(qtyVal)
}

async function submitLoss(qtyVal) {
  const success = await app.handleLossSubmit({
    department_id: parseInt(selectedDept.value),
    ingredient_id: parseInt(selectedIng.value),
    quantity: qtyVal,
    loss_reason: reason.value,
    reported_by: auth.user?.id
  }, auth.user)

  if (success) {
    quantity.value = ''
    selectedIng.value = ''
    if (!isCook.value) selectedDept.value = ''
    isModalOpen.value = false
  } else {
    errorMsg.value = "Erreur lors de la déclaration de la perte."
  }
}
</script>

<template>
  <div>
    <div class="view-title-section">
      <div>
        <h1 class="view-title">
          🚨 Registre des Pertes
        </h1>
        <p style="color: var(--text-secondary); margin-top: 0.25rem;">
          Déclarer et suivre le gaspillage et les freintes.
        </p>
      </div>
      <div class="action-buttons">
        <button
          class="touch-btn"
          @click="isModalOpen = true"
        >
          + Déclarer une perte
        </button>
      </div>
    </div>

    <div class="glass-panel" style="overflow: hidden;">
      <div style="padding: 0.75rem 1rem; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; gap: 1rem;">
        <Input
          v-model="search"
          placeholder="Rechercher un ingrédient, un dépôt ou un déclarant..."
          style="width: 100%; max-width: 320px;"
        />
        <span v-if="filteredLosses.length" style="font-size: 0.8rem; color: var(--text-muted); white-space: nowrap;">
          {{ filteredLosses.length }} résultat(s)
        </span>
      </div>

      <MepsTable
        v-if="filteredLosses.length"
        :columns="[
          { key: 'created_at', label: 'Date', width: '140px' },
          { key: 'ingredient_name', label: 'Ingrédient' },
          { key: 'department_name', label: 'Dépôt' },
          { key: 'quantity', label: 'Quantité Perdue', width: '130px', align: 'right' },
          { key: 'loss_reason', label: 'Motif', width: '160px' },
          { key: 'reported_by_username', label: 'Déclaré par' },
          { key: 'cost_loss', label: 'Perte Sèche', width: '130px', align: 'right' },
          { key: 'opportunity_loss', label: 'Manque à Gagner', width: '150px', align: 'right' },
        ]"
        :rows="filteredLosses"
        :paginated="true"
        :page-size="lossPerPage"
        hoverable
        dense
        @page-change="(p) => { lossPage = p }"
      >
        <template #cell-created_at="{ value }">
          <span style="color: var(--text-secondary); font-size: 0.875rem;">{{ formatDate(value) }}</span>
        </template>

        <template #cell-ingredient_name="{ value }">
          <strong>{{ value }}</strong>
        </template>

        <template #cell-quantity="{ row }">
          <span style="font-weight: 600;">{{ parseFloat(row.quantity).toFixed(2) }} {{ row.unit }}</span>
        </template>

        <template #cell-loss_reason="{ value }">
          <MepsBadge variant="warn">{{ getReasonLabel(value) }}</MepsBadge>
        </template>

        <template #cell-reported_by_username="{ value }">
          <span style="color: var(--text-secondary);">{{ value || '—' }}</span>
        </template>

        <template #cell-cost_loss="{ row }">
          <span style="color: #ef4444; font-weight: 600;">
            {{ isAdmin ? `-${parseFloat(row.cost_loss).toFixed(3)} TND` : '*** TND' }}
          </span>
        </template>

        <template #cell-opportunity_loss="{ row }">
          <span style="color: var(--amber); font-weight: 600;">
            {{ isAdmin ? `-${parseFloat(row.opportunity_loss).toFixed(3)} TND` : '*** TND' }}
          </span>
        </template>
      </MepsTable>

      <div
        v-if="filteredLosses.length === 0"
        style="padding: 2rem; text-align: center; color: var(--text-secondary);"
      >
        Aucune perte déclarée.
      </div>
    </div>

    <!-- Declare Loss Modal -->
    <Modal
      :is-open="isModalOpen"
      title="Déclarer une Perte"
      max-width="520px"
      @close="isModalOpen = false"
    >
      <div
        v-if="errorMsg"
        class="alert-banner alert-banner-danger"
        style="margin-bottom: 1rem;"
      >
        <span>{{ errorMsg }}</span>
      </div>
      <form @submit.prevent="handleSubmit">
        <FormGroup label="Dépôt *" required>
          <Select
            v-model="selectedDept"
            :options="app.departments.map(d => ({ value: d.id, label: d.name }))"
            :disabled="isCook"
            placeholder="-- Choisir --"
          />
        </FormGroup>
        <FormGroup label="Ingrédient *" required>
          <Select
            v-model="selectedIng"
            :options="app.ingredients.map(ing => ({ value: ing.id, label: `${ing.name} (${ing.unit})` }))"
            placeholder="-- Choisir --"
          />
        </FormGroup>
        <FormGroup label="Quantité perdue *" required>
          <Input v-model="quantity" type="number" step="any" placeholder="Ex: 5.0" />
        </FormGroup>
        <FormGroup label="Motif *" required>
          <Select
            v-model="reason"
            :options="[
              { value: 'spoilage', label: 'Périmé / Gâté' },
              { value: 'theft', label: 'Vol / Disparition' },
              { value: 'preparation_error', label: 'Erreur de Préparation' },
              { value: 'overproduction', label: 'Surproduction' },
              { value: 'other', label: 'Autre' },
            ]"
          />
        </FormGroup>
        <div class="modal-footer" style="margin-top: 1rem;">
          <button type="button" class="touch-btn touch-btn-secondary" @click="isModalOpen = false">Annuler</button>
          <button type="submit" class="touch-btn touch-btn-danger">Confirmer la perte</button>
        </div>
      </form>
    </Modal>

    <ConfirmDialog
      :is-open="showLowStockConfirm"
      title="Stock insuffisant"
      :message="`Le stock disponible est de ${lowStockAvailable.toFixed(2)}. Continuer à déclarer ${lowStockQty.toFixed(2)} comme perte ?`"
      confirm-label="Continuer"
      variant="warning"
      @confirm="showLowStockConfirm = false; submitLoss(lowStockQty)"
      @close="showLowStockConfirm = false"
      @cancel="showLowStockConfirm = false"
    />
  </div>
</template>

<style scoped>
@media (max-width: 600px) {
  .action-buttons {
    flex-direction: column;
  }
}
</style>
