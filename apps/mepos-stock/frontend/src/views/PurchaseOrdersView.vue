<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { usePurchaseStore } from '../stores/purchases'
import { useSupplierStore } from '../stores/suppliers'
import { useAuthStore } from '../stores/auth'
import { useAppStore } from '../stores/app'
import {
  MepsPageContainer as PageContainer,
  MepsTable,
  MepsBadge,
  MepsConfirmDialog as ConfirmDialog,
  MepsModal as Modal,
  MepsFormGroup as FormGroup,
  MepsInput as Input,
  MepsSelect as Select
} from '@mepos/ui'
import { useToast } from '@mepos/composables'

const store = usePurchaseStore()
const supplierStore = useSupplierStore()
const auth = useAuthStore()
const app = useAppStore()

const { addToast } = useToast()

onMounted(() => {
  store.fetchOrders(true)
  supplierStore.fetchSuppliers()
  app.fetchData(auth.user)
})

watch([() => store.search, () => store.statusFilter, () => store.supplierFilter, () => store.page], () => {
  store.fetchOrders(true)
})

// Modal state
const showForm = ref(false)
const editingOrder = ref(null)

// Line items
const lineItems = ref([])

const emptyLine = () => ({
  ingredient_id: null,
  ingredient_name: '',
  ordered_quantity: 1,
  unit: 'kg',
  unit_price: 0,
  discount_percent: 0,
  tax_percent: 0,
})

// Form fields
const form = ref({
  supplier_id: null,
  department_id: null,
  expected_delivery_date: '',
  currency: 'TND',
  notes: '',
})

function resetForm() {
  form.value = {
    supplier_id: null,
    department_id: null,
    expected_delivery_date: '',
    currency: 'TND',
    notes: '',
  }
  lineItems.value = [emptyLine()]
}

function openCreateModal() {
  editingOrder.value = null
  resetForm()
  showForm.value = true
}

function editOrder(order) {
  editingOrder.value = order
  form.value = {
    supplier_id: order.supplier_id,
    department_id: order.department_id,
    expected_delivery_date: order.expected_delivery_date ? order.expected_delivery_date.split('T')[0] : '',
    currency: order.currency || 'TND',
    notes: order.notes || '',
  }
  lineItems.value = order.items && order.items.length > 0
    ? order.items.map(item => ({
        ingredient_id: item.ingredient_id,
        ingredient_name: item.ingredient_name || '',
        ordered_quantity: parseFloat(item.ordered_quantity) || 1,
        unit: item.unit || 'kg',
        unit_price: parseFloat(item.unit_price) || 0,
        discount_percent: parseFloat(item.discount_percent) || 0,
        tax_percent: parseFloat(item.tax_percent) || 0,
      }))
    : [emptyLine()]
  showForm.value = true
}

function closeForm() {
  showForm.value = false
  editingOrder.value = null
}

function addLine() {
  lineItems.value.push(emptyLine())
}

function removeLine(index) {
  if (lineItems.value.length > 1) {
    lineItems.value.splice(index, 1)
  }
}

const lineTotal = (item) => {
  const qty = parseFloat(item.ordered_quantity) || 0
  const price = parseFloat(item.unit_price) || 0
  const discount = parseFloat(item.discount_percent) || 0
  const tax = parseFloat(item.tax_percent) || 0
  const subtotal = qty * price
  const afterDiscount = subtotal * (1 - discount / 100)
  return afterDiscount * (1 + tax / 100)
}

const computedSubtotal = computed(() =>
  lineItems.value.reduce((sum, item) => {
    const qty = parseFloat(item.ordered_quantity) || 0
    const price = parseFloat(item.unit_price) || 0
    return sum + qty * price
  }, 0)
)

const computedDiscountTotal = computed(() =>
  lineItems.value.reduce((sum, item) => {
    const qty = parseFloat(item.ordered_quantity) || 0
    const price = parseFloat(item.unit_price) || 0
    const discount = parseFloat(item.discount_percent) || 0
    return sum + qty * price * (discount / 100)
  }, 0)
)

const computedTaxTotal = computed(() =>
  lineItems.value.reduce((sum, item) => {
    const afterDiscount = (parseFloat(item.ordered_quantity) || 0) * (parseFloat(item.unit_price) || 0) * (1 - (parseFloat(item.discount_percent) || 0) / 100)
    const tax = parseFloat(item.tax_percent) || 0
    return sum + afterDiscount * (tax / 100)
  }, 0)
)

const computedGrandTotal = computed(() =>
  lineItems.value.reduce((sum, item) => sum + lineTotal(item), 0)
)

function handleSelectIngredient(index) {
  const ingId = lineItems.value[index].ingredient_id
  if (ingId) {
    const ing = app.ingredients.find(i => i.id === parseInt(ingId))
    if (ing) {
      lineItems.value[index].ingredient_name = ing.name || ''
      lineItems.value[index].unit = ing.purchase_unit || ing.unit || 'kg'
    }
  }
}

async function handleSave() {
  if (!form.value.supplier_id) {
    addToast('Veuillez sélectionner un fournisseur.', 'error')
    return
  }
  if (!form.value.department_id) {
    addToast("Veuillez sélectionner un entrepôt.", 'error')
    return
  }
  if (lineItems.value.length === 0 || lineItems.value.every(l => !l.ingredient_id)) {
    addToast('Veuillez ajouter au moins une ligne avec un ingrédient.', 'error')
    return
  }

  const payload = {
    supplier_id: parseInt(form.value.supplier_id),
    department_id: parseInt(form.value.department_id),
    expected_delivery_date: form.value.expected_delivery_date || null,
    currency: form.value.currency,
    notes: form.value.notes,
    items: lineItems.value.filter(l => l.ingredient_id).map(l => ({
      ingredient_id: parseInt(l.ingredient_id),
      ordered_quantity: parseFloat(l.ordered_quantity) || 1,
      unit: l.unit || 'kg',
      unit_price: parseFloat(l.unit_price) || 0,
      discount_percent: parseFloat(l.discount_percent) || 0,
      tax_percent: parseFloat(l.tax_percent) || 0,
    })),
  }

  try {
    if (editingOrder.value) {
      await store.updateOrder(editingOrder.value.id, payload)
      addToast('Bon de commande mis à jour.')
    } else {
      payload.status = 'draft'
      await store.createOrder(payload)
      addToast('Bon de commande créé.')
    }
    await store.fetchOrders(true)
    closeForm()
  } catch (err) {
    addToast(err.message || "Erreur lors de l'enregistrement.", 'error')
  }
}

// Action confirm dialogs
const confirmAction = ref(null)
const confirmTitle = ref('')
const confirmMessage = ref('')
const confirmVariant = ref('danger')
const confirmLoading = ref(false)
const showConfirm = ref(false)
const actionOrder = ref(null)

function confirmWithDialog(order, action, title, message, variant = 'danger') {
  actionOrder.value = order
  confirmAction.value = action
  confirmTitle.value = title
  confirmMessage.value = message
  confirmVariant.value = variant
  showConfirm.value = true
}

async function handleConfirmedAction() {
  if (!actionOrder.value || !confirmAction.value) return
  confirmLoading.value = true
  const order = actionOrder.value
  try {
    if (confirmAction.value === 'submit') {
      await store.submitOrder(order.id)
      addToast('Bon de commande soumis pour approbation.')
    } else if (confirmAction.value === 'approve') {
      await store.approveOrder(order.id)
      addToast('Bon de commande approuvé.')
    } else if (confirmAction.value === 'reject') {
      await store.rejectOrder(order.id)
      addToast('Bon de commande rejeté.')
    } else if (confirmAction.value === 'cancel') {
      await store.cancelOrder(order.id)
      addToast('Bon de commande annulé.')
    } else if (confirmAction.value === 'close') {
      await store.closeOrder(order.id)
      addToast('Bon de commande clôturé.')
    } else if (confirmAction.value === 'delete') {
      await store.deleteOrder(order.id)
      addToast('Bon de commande supprimé.')
    }
    await store.fetchOrders(true)
  } catch (err) {
    addToast(err.message || "Erreur lors de l'action.", 'error')
  } finally {
    confirmLoading.value = false
    showConfirm.value = false
    actionOrder.value = null
    confirmAction.value = null
  }
}

// Status helpers
const statusLabels = {
  draft: 'Brouillon',
  pending_approval: 'En attente',
  approved: 'Approuvé',
  ordered: 'Commandé',
  partially_received: 'Partiellement reçu',
  received: 'Reçu',
  cancelled: 'Annulé',
  closed: 'Clôturé',
}

const statusVariant = (status) => {
  const map = {
    draft: 'default',
    pending_approval: 'warn',
    approved: 'info',
    ordered: 'info',
    partially_received: 'warn',
    received: 'success',
    cancelled: 'danger',
    closed: 'default',
  }
  return map[status] || 'default'
}

function formatDate(d) {
  if (!d) return '—'
  const date = new Date(d)
  if (isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function formatAmount(val, currency) {
  const num = parseFloat(val) || 0
  const curr = currency || 'TND'
  return `${num.toFixed(3)} ${curr}`
}

// Row actions
function getSupplierName(supplierId) {
  const s = supplierStore.suppliers.find(sp => sp.id === supplierId)
  return s ? s.name : '—'
}

function getWarehouseName(deptId) {
  const d = app.departments.find(dp => dp.id === deptId)
  return d ? d.name : '—'
}

function rowActions(order) {
  const isCook = auth.isCook
  const isManager = auth.isManager
  const isAdmin = auth.isAdmin

  return [
    {
      key: 'view',
      label: 'Voir',
      icon: 'eye',
    },
    {
      key: 'edit',
      label: 'Modifier',
      icon: 'edit',
      hidden: isCook || order.status !== 'draft',
    },
    {
      key: 'submit',
      label: 'Soumettre',
      icon: 'send',
      hidden: isCook || order.status !== 'draft',
    },
    {
      key: 'approve',
      label: 'Approuver',
      icon: 'check',
      hidden: !isAdmin || order.status !== 'pending_approval',
    },
    {
      key: 'reject',
      label: 'Rejeter',
      icon: 'close',
      hidden: !isAdmin || order.status !== 'pending_approval',
      danger: true,
    },
    {
      key: 'cancel',
      label: 'Annuler',
      icon: 'close',
      hidden: ['cancelled', 'closed', 'received'].includes(order.status),
      danger: true,
    },
    {
      key: 'close',
      label: 'Clôturer',
      icon: 'checkCircle',
      hidden: ['cancelled', 'closed', 'draft', 'pending_approval'].includes(order.status),
    },
    {
      key: 'delete',
      label: 'Supprimer',
      icon: 'trash',
      danger: true,
      hidden: !isAdmin || order.status !== 'draft',
    },
  ]
}

function handleRowAction(key, order) {
  if (key === 'view') {
    addToast(`Détails de la commande ${order.reference || order.id}`, 'info')
  } else if (key === 'edit') {
    editOrder(order)
  } else if (key === 'submit') {
    confirmWithDialog(order, 'submit', 'Soumettre le bon de commande',
      `Êtes-vous sûr de vouloir soumettre le bon de commande ${order.reference || ''} pour approbation ?`, 'primary')
  } else if (key === 'approve') {
    confirmWithDialog(order, 'approve', 'Approuver le bon de commande',
      `Êtes-vous sûr de vouloir approuver le bon de commande ${order.reference || ''} ?`, 'primary')
  } else if (key === 'reject') {
    confirmWithDialog(order, 'reject', 'Rejeter le bon de commande',
      `Êtes-vous sûr de vouloir rejeter le bon de commande ${order.reference || ''} ?`, 'danger')
  } else if (key === 'cancel') {
    confirmWithDialog(order, 'cancel', 'Annuler le bon de commande',
      `Êtes-vous sûr de vouloir annuler le bon de commande ${order.reference || ''} ?`, 'danger')
  } else if (key === 'close') {
    confirmWithDialog(order, 'close', 'Clôturer le bon de commande',
      `Êtes-vous sûr de vouloir clôturer le bon de commande ${order.reference || ''} ?`, 'primary')
  } else if (key === 'delete') {
    confirmWithDialog(order, 'delete', 'Supprimer le bon de commande',
      `Êtes-vous sûr de vouloir supprimer le bon de commande ${order.reference || ''} ? Cette action est irréversible.`, 'danger')
  }
}
</script>

<template>
  <PageContainer title="Bons de Commande" subtitle="Gestion des achats et approvisionnements">
    <template #actions>
      <button class="touch-btn" @click="openCreateModal">+ Nouveau Bon de Commande</button>
    </template>
  </PageContainer>

  <div class="table-search-bar" style="padding: 0 1.25rem;">
    <Input
      v-model="store.search"
      placeholder="Rechercher par référence..."
    />
    <span v-if="store.search" class="search-clear-btn" @click="store.search = ''">&times;</span>
  </div>

  <div class="dept-filter-section" style="padding: 0 1.25rem;">
    <Select
      v-model="store.statusFilter"
      :options="[
        { value: '', label: 'Tous les statuts' },
        { value: 'draft', label: 'Brouillon' },
        { value: 'pending_approval', label: 'En attente' },
        { value: 'approved', label: 'Approuvé' },
        { value: 'ordered', label: 'Commandé' },
        { value: 'partially_received', label: 'Partiellement reçu' },
        { value: 'received', label: 'Reçu' },
        { value: 'cancelled', label: 'Annulé' },
        { value: 'closed', label: 'Clôturé' },
      ]"
      style="width: auto;"
    />
    <Select
      v-model="store.supplierFilter"
      :options="[
        { value: '', label: 'Tous les fournisseurs' },
        ...supplierStore.suppliers.map(s => ({ value: s.id, label: s.name })),
      ]"
      style="width: auto;"
    />
  </div>

  <MepsTable
    v-if="!store.loading && store.orders.length"
    :columns="[
      { key: 'reference', label: 'Référence' },
      { key: 'supplier_id', label: 'Fournisseur' },
      { key: 'department_id', label: 'Entrepôt' },
      { key: 'order_date', label: 'Date' },
      { key: 'status', label: 'Statut', sortable: true },
      { key: 'total_amount', label: 'Total', align: 'right' },
      { key: '_actions', label: 'Actions', width: '60px', actions: rowActions },
    ]"
    :rows="store.orders"
    :loading="store.loading"
    :paginated="true"
    :server-pagination="true"
    :current-page="store.page"
    :total-pages="store.totalPages"
    :total-items="store.total"
    hoverable
    @page-change="(p) => store.page = p"
    @action="({ action, row }) => handleRowAction(action, row)"
  >
    <template #cell-reference="{ value }">
      <strong style="color: var(--text-primary);">{{ value || '—' }}</strong>
    </template>

    <template #cell-supplier_id="{ value }">
      {{ getSupplierName(value) }}
    </template>

    <template #cell-department_id="{ value }">
      {{ getWarehouseName(value) }}
    </template>

    <template #cell-order_date="{ value }">
      {{ formatDate(value) }}
    </template>

    <template #cell-status="{ value }">
      <MepsBadge :variant="statusVariant(value)">
        {{ statusLabels[value] || value }}
      </MepsBadge>
    </template>

    <template #cell-total_amount="{ row }">
      <span style="font-weight: 600;">{{ formatAmount(row.total_amount, row.currency) }}</span>
    </template>
  </MepsTable>

  <EmptyState v-else-if="!store.loading" title="Aucun bon de commande" description="Créez votre premier bon de commande pour commencer." />

  <div v-if="store.loading" style="display: flex; flex-direction: column; gap: 0.75rem; padding: 1.25rem;">
    <div v-for="n in 5" :key="n" class="skeleton" style="height: 52px; width: 100%; border-radius: var(--radius-sm);" />
  </div>

  <Modal
    :is-open="showForm"
    :title="editingOrder ? 'Modifier le Bon de Commande' : 'Nouveau Bon de Commande'"
    max-width="900px"
    @close="closeForm"
  >
    <div style="display: flex; flex-direction: column; gap: 1rem;">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
        <FormGroup label="Fournisseur" stacked>
          <Select v-model="form.supplier_id" :options="[
            { value: '', label: 'Sélectionner un fournisseur' },
            ...supplierStore.suppliers.map(s => ({ value: s.id, label: s.name })),
          ]" required />
        </FormGroup>
        <FormGroup label="Entrepôt" stacked>
          <Select v-model="form.department_id" :options="[
            { value: '', label: 'Sélectionner un entrepôt' },
            ...app.departments.map(d => ({ value: d.id, label: d.name })),
          ]" required />
        </FormGroup>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
        <FormGroup label="Date de livraison prévue" stacked>
          <Input v-model="form.expected_delivery_date" type="date" />
        </FormGroup>
        <FormGroup label="Devise" stacked>
          <Select v-model="form.currency" :options="[
            { value: 'TND', label: 'TND' },
            { value: 'EUR', label: 'EUR' },
            { value: 'USD', label: 'USD' },
          ]" />
        </FormGroup>
      </div>
      <FormGroup label="Notes" stacked>
        <Input v-model="form.notes" type="textarea" rows="2" placeholder="Notes optionnelles..." />
      </FormGroup>
    </div>

    <div style="margin-top: 1.5rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
        <h4 style="margin: 0; color: var(--text-primary); font-size: 0.95rem; font-weight: 700;">Lignes de commande</h4>
        <button class="touch-btn touch-btn-sm" @click="addLine">+ Ajouter une ligne</button>
      </div>
      <div style="overflow-x: auto;">
        <table class="mepos-table" style="min-width: 800px;">
          <thead>
            <tr>
              <th style="min-width: 180px;">Ingrédient</th>
              <th style="min-width: 70px;">Qté commandée</th>
              <th style="min-width: 70px;">Unité</th>
              <th style="min-width: 90px;">Prix unitaire</th>
              <th style="min-width: 70px;">Remise %</th>
              <th style="min-width: 60px;">Taxe %</th>
              <th style="min-width: 90px;">Total</th>
              <th style="width: 50px;"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, index) in lineItems" :key="index">
              <td>
                <Select
                  v-model="item.ingredient_id"
                  :options="[
                    { value: null, label: 'Choisir...' },
                    ...app.ingredients.map(ing => ({ value: ing.id, label: ing.name })),
                  ]"
                  @change="handleSelectIngredient(index)"
                />
              </td>
              <td>
                <Input v-model.number="item.ordered_quantity" type="number" min="0" step="0.01" />
              </td>
              <td>
                <Input v-model="item.unit" />
              </td>
              <td>
                <Input v-model.number="item.unit_price" type="number" min="0" step="0.001" />
              </td>
              <td>
                <Input v-model.number="item.discount_percent" type="number" min="0" max="100" step="0.1" />
              </td>
              <td>
                <Input v-model.number="item.tax_percent" type="number" min="0" max="100" step="0.1" />
              </td>
              <td style="font-weight: 600; color: var(--text-primary); white-space: nowrap;">
                {{ lineTotal(item).toFixed(3) }}
              </td>
              <td>
                <button class="touch-btn touch-btn-danger touch-btn-sm" @click="removeLine(index)" :disabled="lineItems.length <= 1" title="Supprimer la ligne">&times;</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 0.25rem; margin-top: 0.75rem; padding-right: 0.5rem;">
        <div style="display: flex; gap: 2rem; font-size: 0.85rem; color: var(--text-secondary);">
          <span>Sous-total : <strong style="color: var(--text-primary);">{{ computedSubtotal.toFixed(3) }}</strong></span>
          <span>Remise totale : <strong style="color: var(--coral);">-{{ computedDiscountTotal.toFixed(3) }}</strong></span>
          <span>Taxe totale : <strong style="color: var(--text-primary);">+{{ computedTaxTotal.toFixed(3) }}</strong></span>
        </div>
        <div style="font-size: 1.1rem; font-weight: 700; color: var(--text-primary); margin-top: 0.25rem;">
          Total général : {{ computedGrandTotal.toFixed(3) }} {{ form.currency }}
        </div>
      </div>
    </div>

    <template #footer>
      <button class="touch-btn touch-btn-secondary" @click="closeForm">Annuler</button>
      <button class="touch-btn" @click="handleSave">{{ editingOrder ? 'Mettre à jour' : 'Créer' }}</button>
    </template>
  </Modal>

  <ConfirmDialog
    :is-open="showConfirm"
    :title="confirmTitle"
    :message="confirmMessage"
    confirm-label="Confirmer"
    :variant="confirmVariant"
    :loading="confirmLoading"
    @confirm="handleConfirmedAction"
    @cancel="showConfirm = false; actionOrder = null; confirmAction = null"
    @close="showConfirm = false; actionOrder = null; confirmAction = null"
  />
</template>
