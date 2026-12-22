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

// ── Par Levels & 2-Step Transit State ──
const parDeptId = ref('')
const parIngId = ref('')
const parMinQty = ref('')
const parTargetQty = ref('')
const parLevelsList = ref([])
const replenishmentSuggestions = ref([])
const isGeneratingReplenishment = ref(false)
const receiveRequest = ref(null)
const receivedQtyInput = ref('')
const receiveNotesInput = ref('')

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

async function fetchParData() {
  if (!isAdminOrManager.value) return
  try {
    const { data: res } = await api.getParLevels(parDeptId.value ? { department_id: parDeptId.value } : undefined)
    if (res.status === 'success') parLevelsList.value = res.data || []

    if (parDeptId.value) {
      const { data: sugRes } = await api.getReplenishmentSuggestions({ department_id: parDeptId.value })
      if (sugRes.status === 'success') replenishmentSuggestions.value = sugRes.data?.suggestions || []
    }
  } catch (err) {
    console.error('Error loading Par Levels:', err)
  }
}

async function handleSaveParLevel() {
  if (!parDeptId.value || !parIngId.value || parMinQty.value === '' || parTargetQty.value === '') {
    addToast({ type: 'error', title: 'Champs requis', message: 'Renseignez dépôt, ingrédient, min et par.' })
    return
  }
  try {
    await api.setParLevel({
      department_id: parseInt(parDeptId.value, 10),
      ingredient_id: parseInt(parIngId.value, 10),
      min_quantity: parseFloat(parMinQty.value),
      par_quantity: parseFloat(parTargetQty.value),
    })
    addToast({ type: 'success', title: 'Par Level enregistré', message: 'Seuils mis à jour.' })
    parMinQty.value = ''
    parTargetQty.value = ''
    await fetchParData()
  } catch (err) {
    addToast({ type: 'error', title: 'Erreur', message: err?.response?.data?.message || 'Erreur lors de la sauvegarde.' })
  }
}

async function handleGenerateReplenishment() {
  if (!parDeptId.value) return
  isGeneratingReplenishment.value = true
  try {
    const { data: res } = await api.generateReplenishmentRequests({
      department_id: parseInt(parDeptId.value, 10),
      source_department_id: centralId.value,
    })
    addToast({
      type: 'success',
      title: 'Réassort généré',
      message: `${res.data?.created_count || 0} demande(s) de réapprovisionnement créée(s).`,
    })
    await Promise.all([fetchRequests(), fetchParData()])
  } catch (err) {
    addToast({ type: 'error', title: 'Erreur', message: err?.response?.data?.message || 'Impossible de générer le réassort.' })
  } finally {
    isGeneratingReplenishment.value = false
  }
}

async function handleDispatchRequest(id) {
  try {
    await api.dispatchTransferRequest(id)
    addToast({ type: 'success', title: 'Expédié', message: 'Marchandise sortie du dépôt source (en transit).' })
    await Promise.all([fetchRequests(), app.fetchData(auth.user)])
  } catch (err) {
    addToast({ type: 'error', title: 'Erreur', message: err?.response?.data?.message || 'Erreur lors de l\'expédition.' })
  }
}

function openReceiveModal(row) {
  receiveRequest.value = row
  receivedQtyInput.value = String(row.quantity)
  receiveNotesInput.value = ''
}

async function confirmReceive() {
  if (!receiveRequest.value) return
  try {
    const qty = parseFloat(receivedQtyInput.value)
    await api.receiveTransferRequest(receiveRequest.value.id, {
      received_quantity: qty,
      notes: receiveNotesInput.value || undefined,
    })
    addToast({ type: 'success', title: 'Réception confirmée', message: 'Stock destination mis à jour.' })
    receiveRequest.value = null
    await Promise.all([fetchRequests(), app.fetchData(auth.user), fetchParData()])
  } catch (err) {
    addToast({ type: 'error', title: 'Erreur', message: err?.response?.data?.message || 'Erreur lors de la réception.' })
  }
}

let interval = null
onMounted(() => {
  if (!parDeptId.value && kitchenId.value) parDeptId.value = String(kitchenId.value)
  fetchRequests()
  fetchParData()
  interval = setInterval(fetchRequests, 5000)
})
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
            <MepsBadge :variant="row.status === 'approved' || row.status === 'received' ? 'success' : row.status === 'rejected' ? 'danger' : row.status === 'in_transit' ? 'info' : 'warn'">
              {{ row.status === 'approved' ? 'Validé' : row.status === 'received' ? 'Reçu' : row.status === 'in_transit' ? 'En transit' : row.status === 'rejected' ? 'Refusé' : 'En attente' }}
            </MepsBadge>
          </template>

          <template #cell-validated_by_username="{ row }">
            <span style="color: var(--text-secondary); font-size: 0.875rem;">
              {{ row.validated_by_username ? `@${row.validated_by_username}` : '-' }}
            </span>
          </template>

          <template #cell-actions="{ row }">
            <div v-if="row.status === 'pending'" style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
              <button class="touch-btn touch-btn-sm" style="background: var(--emerald); color: white; border: none; padding: 0.3rem 0.55rem; border-radius: var(--radius-sm); cursor: pointer; font-size: 0.75rem;" @click="handleValidateRequest(row.id)">Valider</button>
              <button class="touch-btn touch-btn-sm" style="background: var(--indigo); color: white; border: none; padding: 0.3rem 0.55rem; border-radius: var(--radius-sm); cursor: pointer; font-size: 0.75rem;" @click="handleDispatchRequest(row.id)">Expédier</button>
              <button class="touch-btn touch-btn-sm" style="background: var(--coral); color: white; border: none; padding: 0.3rem 0.55rem; border-radius: var(--radius-sm); cursor: pointer; font-size: 0.75rem;" @click="handleRejectRequest(row.id)">Refuser</button>
            </div>
            <div v-else-if="row.status === 'in_transit'" style="display: flex; gap: 0.4rem;">
              <button class="touch-btn touch-btn-sm" style="background: var(--emerald); color: white; border: none; padding: 0.3rem 0.6rem; border-radius: var(--radius-sm); cursor: pointer; font-size: 0.78rem;" @click="openReceiveModal(row)">Confirmer réception</button>
            </div>
            <span v-else style="color: var(--text-muted); font-size: 0.85rem;">
              {{ row.transit_loss_quantity > 0 ? `Perte transit: ${row.transit_loss_quantity}` : 'Traité' }}
            </span>
          </template>
        </MepsTable>
      </div>
    </div>

    <!-- Par Levels & 1-Click Replenishment (Admin/Manager) -->
    <div v-if="isAdminOrManager" class="glass-panel" style="padding: 2rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem;">
        <div>
          <h2 style="font-size: 1.35rem; margin-bottom: 0.25rem;">🎯 Niveaux « Par Level » & Réassort 1-Clic</h2>
          <p style="color: var(--text-secondary); font-size: 0.88rem;">Définissez le stock minimum et idéal de chaque point de vente (Bar, Cuisine, Lounge).</p>
        </div>
        <button
          v-if="replenishmentSuggestions.length > 0"
          class="touch-btn touch-btn-primary"
          :disabled="isGeneratingReplenishment"
          @click="handleGenerateReplenishment"
        >
          {{ isGeneratingReplenishment ? 'Génération...' : `⚡ Générer ${replenishmentSuggestions.length} demande(s)` }}
        </button>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 0.75rem; align-items: end; margin-bottom: 1.25rem;">
        <FormGroup label="Dépôt cible">
          <Select
            v-model="parDeptId"
            :options="app.departments.filter(d => d.stock_type === 'isolated').map(d => ({ value: String(d.id), label: d.name }))"
            @update:model-value="fetchParData"
          />
        </FormGroup>
        <FormGroup label="Ingrédient">
          <Select
            v-model="parIngId"
            :options="app.ingredients.map(i => ({ value: String(i.id), label: `${i.name} (${i.unit})` }))"
            placeholder="-- Choisir --"
          />
        </FormGroup>
        <FormGroup label="Min alerte">
          <Input v-model="parMinQty" type="number" step="any" placeholder="Ex: 2" />
        </FormGroup>
        <FormGroup label="Stock cible (Par)">
          <Input v-model="parTargetQty" type="number" step="any" placeholder="Ex: 6" />
        </FormGroup>
        <button class="touch-btn touch-btn-primary" style="min-height: 40px;" @click="handleSaveParLevel">Enregistrer Par</button>
      </div>

      <div v-if="replenishmentSuggestions.length > 0" style="padding: 1rem; border-radius: 10px; background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.25); margin-bottom: 1rem;">
        <strong>Sous le seuil min ({{ replenishmentSuggestions.length }}) :</strong>
        <span v-for="(s, idx) in replenishmentSuggestions" :key="s.ingredient_id" style="margin-left: 0.5rem; font-size: 0.85rem;">
          {{ s.ingredient_name }} ({{ s.current_quantity }}/{{ s.par_quantity }} {{ s.unit }} → +{{ s.suggested_quantity }}){{ idx < replenishmentSuggestions.length - 1 ? ',' : '' }}
        </span>
      </div>

      <MepsTable
        v-if="parLevelsList.length > 0"
        :columns="[
          { key: 'department_name', label: 'Dépôt' },
          { key: 'ingredient_name', label: 'Ingrédient' },
          { key: 'min_quantity', label: 'Min', align: 'right' },
          { key: 'par_quantity', label: 'Par (Cible)', align: 'right' },
        ]"
        :rows="parLevelsList"
        hoverable
        dense
      >
        <template #cell-min_quantity="{ row }">{{ row.min_quantity }} {{ row.unit }}</template>
        <template #cell-par_quantity="{ row }"><strong>{{ row.par_quantity }} {{ row.unit }}</strong></template>
      </MepsTable>
    </div>

    <!-- Receive Transit Modal -->
    <div v-if="receiveRequest" style="position: fixed; inset: 0; background: rgba(0,0,0,0.65); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1rem;">
      <div class="glass-panel" style="padding: 1.5rem; width: 100%; max-width: 420px;">
        <h3 style="margin-top: 0;">📥 Confirmer la réception</h3>
        <p style="font-size: 0.88rem; color: var(--text-secondary);">
          {{ receiveRequest.ingredient_name }} — Expédié : <strong>{{ receiveRequest.quantity }} {{ receiveRequest.ingredient_unit }}</strong>
        </p>
        <FormGroup label="Quantité réellement reçue" required>
          <Input v-model="receivedQtyInput" type="number" step="any" />
        </FormGroup>
        <FormGroup label="Note (si casse / écart en transit)">
          <Input v-model="receiveNotesInput" placeholder="Ex: 1 bouteille cassée" />
        </FormGroup>
        <div style="display: flex; gap: 0.75rem; justify-content: flex-end; margin-top: 1rem;">
          <button class="touch-btn touch-btn-secondary" @click="receiveRequest = null">Annuler</button>
          <button class="touch-btn touch-btn-primary" @click="confirmReceive">Confirmer</button>
        </div>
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
