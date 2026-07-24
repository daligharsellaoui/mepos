<script setup>
import { ref, computed, watch, onMounted, onUnmounted, inject } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useAppStore } from '../stores/app'
import { api } from '../api'
import { MepsConfirmDialog as ConfirmDialog, MepsTable, MepsBadge, MepsFormGroup as FormGroup, MepsInput as Input, MepsSelect as Select } from '@mepos/ui'

const addToast = inject('addToast')

const auth = useAuthStore()
const app = useAppStore()

const isAdminOrManager = computed(() => auth.isAdmin || auth.isManager)
const isCook = computed(() => auth.isCook)

function findCentralDept() {
  return app.departments.find(d =>
    d.name.toLowerCase().includes('central') ||
    d.name.toLowerCase().includes('principal') ||
    d.name.toLowerCase().includes('main')
  ) || app.departments[0]
}

function findKitchenDept() {
  return app.departments.find(d =>
    d.name.toLowerCase().includes('cuisine') ||
    d.name.toLowerCase().includes('kitchen')
  ) || app.departments.find(d => d.id !== (findCentralDept()?.id || null)) || app.departments[0]
}

const centralDept = computed(() => findCentralDept())
const kitchenDept = computed(() => findKitchenDept())
const centralId = computed(() => centralDept.value ? centralDept.value.id : 1)
const kitchenId = computed(() => kitchenDept.value ? kitchenDept.value.id : 2)

const srcDept = ref('')
const destDept = ref('')
const selectedIng = ref('')
const quantity = ref('')
const errorMsg = ref(null)
const successMsg = ref(null)
const isSubmitting = ref(false)
const showValidateConfirm = ref(false)
const showRejectConfirm = ref(false)
const pendingRequestId = ref(null)
const requests = ref([])

const requestPage = ref(1)
const requestPerPage = ref(10)

watch(() => requests.value.length, () => { requestPage.value = 1 })

watch(() => app.departments, (depts) => {
  if (depts.length > 0) {
    srcDept.value = centralId.value.toString()
    destDept.value = isCook.value ? kitchenId.value.toString() : ''
  }
}, { immediate: true })

async function fetchRequests() {
  try {
    const { data: resJson } = await api.getTransferRequests()
    if (resJson.status === 'success') {
      if (isCook.value) {
        requests.value = resJson.data.filter(r => r.destination_department_id === kitchenId.value || r.source_department_id === kitchenId.value)
      } else {
        requests.value = resJson.data
      }
    }
  } catch (err) {
    console.error('Error fetching transfer requests:', err)
  }
}

let interval = null
onMounted(() => { fetchRequests(); interval = setInterval(fetchRequests, 5000) })
onUnmounted(() => { if (interval) clearInterval(interval) })

async function handleSubmit() {
  errorMsg.value = null
  successMsg.value = null

  if (!srcDept.value || !destDept.value || !selectedIng.value || !quantity.value) {
    errorMsg.value = "Veuillez remplir tous les champs."
    return
  }
  if (srcDept.value === destDept.value) {
    errorMsg.value = "Les dépôts doivent être différents."
    return
  }
  const qtyVal = parseFloat(quantity.value)
  if (isNaN(qtyVal) || qtyVal <= 0) {
    errorMsg.value = "La quantité doit être supérieure à 0."
    return
  }

  const srcStock = app.stocks.find(s => s.department_id === parseInt(srcDept.value) && s.ingredient_id === parseInt(selectedIng.value))
  if (qtyVal > (srcStock ? parseFloat(srcStock.quantity) : 0)) {
    errorMsg.value = `Stock insuffisant. Disponible: ${srcStock ? parseFloat(srcStock.quantity).toFixed(2) : 0}.`
    return
  }

  isSubmitting.value = true
  try {
    if (isCook.value) {
      const { data: resJson } = await api.createTransferRequest({
        source_department_id: parseInt(srcDept.value),
        destination_department_id: parseInt(destDept.value),
        ingredient_id: parseInt(selectedIng.value),
        quantity: qtyVal,
        requested_by: auth.user?.id
      })
      if (resJson.status === 'success') {
        successMsg.value = "Demande de recharge soumise !"
        addToast({ type: 'success', title: 'Demande envoyée', message: 'Votre demande de recharge a été soumise pour validation.' })
        quantity.value = ''; selectedIng.value = ''
        fetchRequests()
      } else {
        errorMsg.value = resJson.message || "Erreur."
        addToast({ type: 'error', title: 'Erreur', message: resJson.message || 'Erreur lors de la soumission.' })
      }
    } else {
      const success = await app.handleTransferSubmit({
        source_department_id: parseInt(srcDept.value),
        destination_department_id: parseInt(destDept.value),
        ingredient_id: parseInt(selectedIng.value),
        quantity: qtyVal
      }, auth.user)
      if (success) {
        successMsg.value = "Transfert effectué avec succès !"
        addToast({ type: 'success', title: 'Transfert effectué', message: 'Le transfert de stock a été réalisé avec succès.' })
        quantity.value = ''; selectedIng.value = ''; destDept.value = ''
        fetchRequests()
      } else {
        errorMsg.value = "Erreur lors du transfert."
        addToast({ type: 'error', title: 'Erreur', message: 'Erreur lors du transfert.' })
      }
    }
  } catch {
    errorMsg.value = "Erreur réseau."
    addToast({ type: 'error', title: 'Erreur réseau', message: 'Impossible de contacter le serveur.' })
  } finally {
    isSubmitting.value = false
  }
}

async function handleValidateRequest(id) {
  pendingRequestId.value = id
  showValidateConfirm.value = true
}

async function handleRejectRequest(id) {
  pendingRequestId.value = id
  showRejectConfirm.value = true
}

async function confirmValidate() {
  showValidateConfirm.value = false
  const id = pendingRequestId.value
  pendingRequestId.value = null
  try {
    const { data: resJson } = await api.approveTransferRequest(id, auth.user?.id)
    if (resJson.status === 'success') {
      successMsg.value = "Demande approuvée !"
      addToast({ type: 'success', title: 'Demande approuvée', message: 'Le transfert a été validé et les stocks mis à jour.' })
      fetchRequests(); app.fetchData(auth.user)
    } else {
      errorMsg.value = "Erreur: " + resJson.message
      addToast({ type: 'error', title: 'Erreur', message: resJson.message })
    }
  } catch {
    errorMsg.value = "Erreur de connexion."
    addToast({ type: 'error', title: 'Erreur réseau', message: 'Impossible de contacter le serveur.' })
  }
}

async function confirmReject() {
  showRejectConfirm.value = false
  const id = pendingRequestId.value
  pendingRequestId.value = null
  try {
    const { data: resJson } = await api.rejectTransferRequest(id, auth.user?.id)
    if (resJson.status === 'success') {
      successMsg.value = "Demande rejetée."
      addToast({ type: 'warning', title: 'Demande rejetée', message: 'La demande de transfert a été refusée.' })
      fetchRequests()
    } else {
      errorMsg.value = "Erreur: " + resJson.message
      addToast({ type: 'error', title: 'Erreur', message: resJson.message })
    }
  } catch {
    errorMsg.value = "Erreur de connexion."
    addToast({ type: 'error', title: 'Erreur réseau', message: 'Impossible de contacter le serveur.' })
  }
}
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 2rem;">
    <div class="view-title-section">
      <div>
        <h1 class="view-title">
          📦 Recharges & Transferts
        </h1>
        <p style="color: var(--text-secondary); margin-top: 0.25rem;">
          {{ isCook ? "Demander le réapprovisionnement de votre cuisine." : "Valider les recharges et gérer les transferts directs." }}
        </p>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 2rem;">
      <!-- Transfer Form -->
      <div
        class="glass-panel"
        style="padding: 2rem;"
      >
        <h2 style="font-size: 1.4rem; margin-bottom: 0.5rem;">
          {{ isCook ? "Demander une recharge" : "Transfert Direct" }}
        </h2>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 1.5rem;">
          {{ isCook ? "Demande à valider par le gérant." : "Transférer instantanément les stocks." }}
        </p>

        <div
          v-if="errorMsg"
          class="alert-banner alert-banner-danger"
        >
          <span>{{ errorMsg }}</span>
        </div>
        <div
          v-if="successMsg"
          class="alert-banner"
          style="background: rgba(16,185,129,0.1); border-color: rgba(16,185,129,0.2); color: var(--emerald);"
        >
          <span>{{ successMsg }}</span>
        </div>

        <form @submit.prevent="handleSubmit">
          <FormGroup label="Dépôt Source">
            <Input
              v-if="isCook"
              :model-value="centralDept?.name || 'Dépôt Central'"
              disabled
            />
            <Select
              v-else
              v-model="srcDept"
              :options="app.departments.filter(d => d.stock_type === 'isolated').map(d => ({ value: d.id, label: d.name }))"
            />
          </FormGroup>
          <FormGroup label="Dépôt Destination *" required>
            <Input
              v-if="isCook"
              :model-value="kitchenDept?.name || 'Cuisine Centrale'"
              disabled
            />
            <Select
              v-else
              v-model="destDept"
              :options="app.departments.filter(d => d.stock_type === 'isolated' && d.id !== parseInt(srcDept)).map(d => ({ value: d.id, label: d.name }))"
              placeholder="-- Choisir --"
            />
          </FormGroup>
          <FormGroup label="Ingrédient *" required>
            <Select
              v-model="selectedIng"
              :options="app.ingredients.map(ing => ({ value: ing.id, label: `${ing.name} (Dispo: ${(app.stocks.find(s => s.department_id === parseInt(srcDept) && s.ingredient_id === ing.id)?.quantity || '0')} ${ing.unit})` }))"
              placeholder="-- Choisir --"
            />
          </FormGroup>
          <FormGroup label="Quantité *" required>
            <Input v-model="quantity" type="number" step="any" placeholder="Ex: 5.0" />
          </FormGroup>
          <button
            type="submit"
            class="touch-btn"
            style="width: 100%; margin-top: 1rem;"
            :disabled="isSubmitting"
          >
            {{ isSubmitting ? "Envoi..." : isCook ? "Demander" : "Confirmer" }}
          </button>
        </form>
      </div>

      <!-- Stock Distribution -->
      <div
        class="glass-panel"
        style="padding: 2rem;"
      >
        <h2 style="font-size: 1.4rem; margin-bottom: 0.5rem;">
          État des stocks isolés
        </h2>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 1.5rem;">
          Distribution actuelle des stocks.
        </p>
        <div class="panel-content-scroll" style="display: flex; flex-direction: column; gap: 1rem;">
          <div
            v-for="ing in app.ingredients"
            :key="ing.id"
            style="padding: 1rem; background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); border-radius: 12px;"
          >
            <strong style="font-size: 1rem;">{{ ing.name }}</strong>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 0.5rem; font-size: 0.875rem;">
              <div>
                <span style="color: var(--text-secondary);">{{ centralDept?.name || 'Central' }} :</span>
                <div style="font-weight: 600; color: var(--text-primary);">
                  {{ (app.stocks.find(s => s.department_id === centralId && s.ingredient_id === ing.id)?.quantity || '0') }} {{ ing.unit }}
                </div>
              </div>
              <div>
                <span style="color: var(--text-secondary);">{{ kitchenDept?.name || 'Cuisine' }} :</span>
                <div style="font-weight: 600; color: var(--indigo);">
                  {{ (app.stocks.find(s => s.department_id === kitchenId && s.ingredient_id === ing.id)?.quantity || '0') }} {{ ing.unit }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Transfer Requests -->
    <div
      class="glass-panel"
      style="padding: 2rem;"
    >
      <h2 style="font-size: 1.4rem; margin-bottom: 0.5rem;">
        📋 Suivi des Demandes
      </h2>
      <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 1.5rem;">
        Demandes de recharge en attente ou traitées.
      </p>
      <div class="table-wrapper">
        <div
          v-if="requests.length === 0"
          style="padding: 2rem; text-align: center; color: var(--text-secondary);"
        >
          Aucune demande.
        </div>
        <MepsTable
          v-else
          :columns="[
            { key: 'created_at', label: 'Date', width: '100px' },
            { key: 'requested_by_username', label: 'Demandeur' },
            { key: 'ingredient_name', label: 'Ingrédient' },
            { key: 'quantity', label: 'Qté', align: 'right', width: '80px' },
            { key: 'source_department_name', label: 'Trajet' },
            { key: 'status', label: 'Statut', width: '110px' },
            { key: 'validated_by_username', label: 'Traité par' },
            ...(isAdminOrManager ? [{ key: 'actions', label: 'Actions', width: '150px' }] : []),
          ]"
          :rows="requests"
          :paginated="true"
          :page-size="requestPerPage"
          hoverable
          dense
          @page-change="(p) => { requestPage = p }"
        >
          <template #cell-created_at="{ value }">
            <span style="color: var(--text-secondary); font-size: 0.875rem;">
              {{ new Date(value).toLocaleString('fr-TN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) }}
            </span>
          </template>

          <template #cell-requested_by_username="{ value }">
            <span style="color: var(--text-primary);">@{{ value }}</span>
          </template>

          <template #cell-ingredient_name="{ value }">
            <strong>{{ value }}</strong>
          </template>

          <template #cell-quantity="{ row }">
            <span style="font-weight: 600;">{{ parseFloat(row.quantity).toFixed(2) }} {{ row.ingredient_unit }}</span>
          </template>

          <template #cell-source_department_name="{ row }">
            <span style="font-size: 0.875rem;">{{ row.source_department_name }} → {{ row.destination_department_name }}</span>
          </template>

          <template #cell-status="{ row }">
            <MepsBadge :variant="row.status === 'approved' ? 'success' : row.status === 'rejected' ? 'danger' : 'warn'">
              {{ row.status === 'approved' ? 'Validé' : row.status === 'rejected' ? 'Refusé' : 'En attente' }}
            </MepsBadge>
          </template>

          <template #cell-validated_by_username="{ row }">
            <span style="color: var(--text-secondary); font-size: 0.875rem;">
              {{ row.validated_by_username ? `@${row.validated_by_username}` : '-' }}
            </span>
          </template>

          <template #cell-actions="{ row }">
            <div v-if="row.status === 'pending'" style="display: flex; gap: 0.5rem;">
              <button class="touch-btn touch-btn-sm" style="background: var(--emerald); color: white; border: none; padding: 0.3rem 0.6rem; border-radius: var(--radius-sm); cursor: pointer; font-size: 0.78rem;" @click="handleValidateRequest(row.id)">Valider</button>
              <button class="touch-btn touch-btn-sm" style="background: var(--coral); color: white; border: none; padding: 0.3rem 0.6rem; border-radius: var(--radius-sm); cursor: pointer; font-size: 0.78rem;" @click="handleRejectRequest(row.id)">Refuser</button>
            </div>
            <span v-else style="color: var(--text-muted); font-size: 0.85rem;">Traité</span>
          </template>
        </MepsTable>
      </div>
    </div>

    <ConfirmDialog
      :is-open="showValidateConfirm"
      title="Valider la demande"
      message="Approuver cette demande de recharge ?"
      confirm-label="Approuver"
      variant="primary"
      @confirm="confirmValidate"
      @close="showValidateConfirm = false"
      @cancel="showValidateConfirm = false"
    />
    <ConfirmDialog
      :is-open="showRejectConfirm"
      title="Refuser la demande"
      message="Rejeter cette demande de recharge ?"
      confirm-label="Refuser"
      variant="danger"
      @confirm="confirmReject"
      @close="showRejectConfirm = false"
      @cancel="showRejectConfirm = false"
    />
  </div>
</template>
