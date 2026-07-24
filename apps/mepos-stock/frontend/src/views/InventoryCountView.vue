<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useAppStore } from '../stores/app'
import { useInventoryCountStore } from '../stores/inventoryCounts'
import { MepsPageContainer as PageContainer, MepsModal as Modal, MepsConfirmDialog as ConfirmDialog, MepsTable, MepsBadge, MepsFormGroup as FormGroup, MepsInput as Input, MepsSelect as Select } from '@mepos/ui'
import { useToast } from '@mepos/composables'

const { addToast } = useToast()

const auth = useAuthStore()
const app = useAppStore()
const store = useInventoryCountStore()

const showCreateModal = ref(false)
const showDiscrepanciesModal = ref(false)
const showApproveConfirm = ref(false)
const showCancelConfirm = ref(false)
const selectedActionId = ref(null)
const isProcessing = ref(false)

const createWarehouse = ref('')
const createNotes = ref('')
const createError = ref('')

const editingItem = ref(null)
const editQuantity = ref('')
const editReason = ref('')
const editNotes = ref('')

const dateFrom = ref('')
const dateTo = ref('')

const statusLabel = {
  draft: 'Brouillon',
  in_progress: 'En cours',
  completed: 'Terminé',
  approved: 'Approuvé',
  cancelled: 'Annulé',
}

const isEditable = computed(() =>
  store.currentSession &&
  (store.currentSession.status === 'draft' || store.currentSession.status === 'in_progress')
)

function discrepancyCount(session) {
  if (!session.items) return 0
  return session.items.filter(i => parseFloat(i.difference || 0) !== 0).length
}

function formatDate(d) {
  if (!d) return '-'
  return new Date(d).toLocaleString('fr-TN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function selectSession(session) {
  store.fetchSession(session.id)
}

function closeSession() {
  store.currentSession = null
}

async function handleCreateSession() {
  createError.value = ''
  if (!createWarehouse.value) {
    createError.value = 'Veuillez sélectionner un entrepôt.'
    return
  }
  isProcessing.value = true
  try {
    await store.createSession({
      warehouse_id: parseInt(createWarehouse.value),
      notes: createNotes.value || null,
    })
    addToast({ type: 'success', title: 'Session créée', message: 'Les articles ont été chargés automatiquement.' })
    showCreateModal.value = false
    createWarehouse.value = ''
    createNotes.value = ''
  } catch (err) {
    createError.value = err.message
  } finally {
    isProcessing.value = false
  }
}

function startEditItem(item) {
  if (!isEditable.value) return
  editingItem.value = item.id
  editQuantity.value = item.actual_quantity ?? item.expected_quantity ?? ''
  editReason.value = item.reason ?? ''
  editNotes.value = item.notes ?? ''
}

function cancelEdit() {
  editingItem.value = null
}

async function saveItem(item) {
  isProcessing.value = true
  try {
    await store.updateItem(item.id, {
      actual_quantity: parseFloat(editQuantity.value) || 0,
      reason: editReason.value || null,
      notes: editNotes.value || null,
    })
    await store.fetchSession(store.currentSession.value.id)
    addToast({ type: 'success', title: 'Article mis à jour', message: 'Les modifications ont été enregistrées.' })
    cancelEdit()
  } catch (err) {
    addToast({ type: 'error', title: 'Erreur', message: err.message })
  } finally {
    isProcessing.value = false
  }
}

async function handleStartSession(id) {
  isProcessing.value = true
  try {
    await store.startSession(id)
    await store.fetchSessions(true)
    if (store.currentSession.value?.id === id) await store.fetchSession(id)
    addToast({ type: 'success', title: 'Comptage démarré', message: 'La session est maintenant en cours.' })
  } catch (err) {
    addToast({ type: 'error', title: 'Erreur', message: err.message })
  } finally {
    isProcessing.value = false
  }
}

async function handleCompleteSession(id) {
  const session = store.currentSession.value
  if (session?.items) {
    const incomplete = session.items.filter(i => {
      const aq = parseFloat(i.actual_quantity)
      return aq <= 0 && !i.notes
    })
    if (incomplete.length > 0) {
      addToast({
        type: 'warning', title: 'Articles incomplets',
        message: `${incomplete.length} article(s) n'ont pas de quantité réelle ou de note.`
      })
      return
    }
  }
  isProcessing.value = true
  try {
    await store.completeSession(id)
    await store.fetchSessions(true)
    if (store.currentSession.value?.id === id) await store.fetchSession(id)
    addToast({ type: 'success', title: 'Comptage terminé', message: 'La session est en attente d\'approbation.' })
  } catch (err) {
    addToast({ type: 'error', title: 'Erreur', message: err.message })
  } finally {
    isProcessing.value = false
  }
}

function openApproveConfirm(id) {
  selectedActionId.value = id
  showApproveConfirm.value = true
}

async function confirmApprove() {
  showApproveConfirm.value = false
  const id = selectedActionId.value
  selectedActionId.value = null
  isProcessing.value = true
  try {
    await store.approveSession(id)
    await store.fetchSessions(true)
    await app.fetchData(auth.user)
    if (store.currentSession.value?.id === id) await store.fetchSession(id)
    addToast({ type: 'success', title: 'Inventaire approuvé', message: 'Les ajustements de stock ont été appliqués.' })
  } catch (err) {
    addToast({ type: 'error', title: 'Erreur', message: err.message })
  } finally {
    isProcessing.value = false
  }
}

function openCancelConfirm(id) {
  selectedActionId.value = id
  showCancelConfirm.value = true
}

async function confirmCancel() {
  showCancelConfirm.value = false
  const id = selectedActionId.value
  selectedActionId.value = null
  isProcessing.value = true
  try {
    await store.cancelSession(id)
    await store.fetchSessions(true)
    if (store.currentSession.value?.id === id) store.currentSession.value = null
    addToast({ type: 'warning', title: 'Session annulée', message: 'La session a été annulée.' })
  } catch (err) {
    addToast({ type: 'error', title: 'Erreur', message: err.message })
  } finally {
    isProcessing.value = false
  }
}

function openDiscrepancies(session) {
  store.fetchDiscrepancies(session.id)
  showDiscrepanciesModal.value = true
}

const sortedDiscrepancies = computed(() =>
  [...store.discrepancies].sort(
    (a, b) => Math.abs(parseFloat(b.difference || 0)) - Math.abs(parseFloat(a.difference || 0))
  )
)

watch([store.statusFilter, store.warehouseFilter, store.dateFrom, store.dateTo], () => {
  store.fetchSessions(true)
})

watch([dateFrom, dateTo], ([f, t]) => {
  store.dateFrom = f
  store.dateTo = t
})

onMounted(() => {
  if (auth.user) {
    app.fetchData(auth.user)
    store.fetchSessions(true)
  }
})
</script>

<template>
  <PageContainer title="Inventaire Physique" subtitle="Comptage et ajustement des stocks">
    <template #actions>
      <button class="touch-btn" @click="showCreateModal = true">
        + Nouvelle Session
      </button>
    </template>

    <div class="glass-panel" style="padding: 1rem; margin-bottom: 1.5rem; display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: end;">
      <FormGroup label="Statut" style="margin: 0; min-width: 140px;">
        <Select v-model="store.statusFilter" :options="[
          { value: '', label: 'Tous' },
          { value: 'draft', label: 'Brouillon' },
          { value: 'in_progress', label: 'En cours' },
          { value: 'completed', label: 'Terminé' },
          { value: 'approved', label: 'Approuvé' },
          { value: 'cancelled', label: 'Annulé' },
        ]" />
      </FormGroup>
      <FormGroup label="Entrepôt" style="margin: 0; min-width: 180px;">
        <Select v-model="store.warehouseFilter" :options="[
          { value: '', label: 'Tous' },
          ...app.departments.map(d => ({ value: d.id, label: d.name })),
        ]" />
      </FormGroup>
      <FormGroup label="Du" style="margin: 0;">
        <Input v-model="dateFrom" type="date" />
      </FormGroup>
      <FormGroup label="Au" style="margin: 0;">
        <Input v-model="dateTo" type="date" />
      </FormGroup>
    </div>

    <div class="glass-panel table-wrapper">
      <div v-if="store.loading && store.sessions.length === 0" style="padding: 2rem; text-align: center; color: var(--text-secondary);">
        Chargement...
      </div>
      <div v-else-if="store.sessions.length === 0" style="padding: 2rem; text-align: center; color: var(--text-secondary);">
        Aucune session d'inventaire trouvée.
      </div>
      <MepsTable
        v-else
        :columns="[
          { key: 'id', label: '#', width: '60px' },
          { key: 'warehouse', label: 'Entrepôt' },
          { key: 'created_at', label: 'Date' },
          { key: 'status', label: 'Statut', width: '100px' },
          { key: 'counted_by', label: 'Compté par' },
          { key: 'approved_by', label: 'Approuvé par' },
          { key: 'discrepancies', label: 'Écarts', width: '80px', align: 'center' },
          { key: '_actions', label: 'Actions', width: '360px' },
        ]"
        :rows="store.sessions"
        :loading="store.loading"
        :paginated="true"
        :server-pagination="true"
        :current-page="store.page"
        :total-pages="store.totalPages"
        hoverable
        @row-click="(row) => selectSession(row)"
        @page-change="(p) => { store.page = p; store.fetchSessions(true) }"
      >
        <template #cell-id="{ value }">#{{ value }}</template>

        <template #cell-warehouse="{ row }">
          {{ row.warehouse_name || (app.departments.find(d => d.id === row.warehouse_id)?.name) || '-' }}
        </template>

        <template #cell-created_at="{ value }">
          <span style="color: var(--text-secondary); font-size: 0.875rem;">{{ formatDate(value) }}</span>
        </template>

        <template #cell-status="{ value }">
          <MepsBadge :variant="value === 'approved' ? 'success' : value === 'cancelled' ? 'danger' : value === 'completed' ? 'info' : 'warn'">
            {{ statusLabel[value] || value }}
          </MepsBadge>
        </template>

        <template #cell-counted_by="{ row }">
          <span style="font-size: 0.875rem;">{{ row.counted_by_username || '-' }}</span>
        </template>

        <template #cell-approved_by="{ row }">
          <span style="font-size: 0.875rem;">{{ row.approved_by_username || '-' }}</span>
        </template>

        <template #cell-discrepancies="{ row }">
          <MepsBadge :variant="discrepancyCount(row) > 0 ? 'danger' : 'success'">{{ discrepancyCount(row) }}</MepsBadge>
        </template>

        <template #cell-_actions="{ row }">
          <div style="display: flex; gap: 0.35rem; flex-wrap: wrap;">
            <button class="touch-btn touch-btn-sm touch-btn-secondary" @click.stop="selectSession(row)" title="Voir">Voir</button>
            <button v-if="row.status === 'draft'" class="touch-btn touch-btn-sm" style="background: var(--indigo);" @click.stop="handleStartSession(row.id)" :disabled="isProcessing">Démarrer</button>
            <button v-if="row.status === 'in_progress'" class="touch-btn touch-btn-sm" style="background: var(--teal);" @click.stop="handleCompleteSession(row.id)" :disabled="isProcessing">Terminer</button>
            <button v-if="row.status === 'completed'" class="touch-btn touch-btn-sm" style="background: var(--emerald);" @click.stop="openApproveConfirm(row.id)" :disabled="isProcessing">Approuver</button>
            <button v-if="row.status !== 'approved' && row.status !== 'cancelled'" class="touch-btn touch-btn-sm touch-btn-secondary" @click.stop="openCancelConfirm(row.id)" :disabled="isProcessing">Annuler</button>
            <button v-if="row.status === 'completed' || row.status === 'approved'" class="touch-btn touch-btn-sm touch-btn-secondary" @click.stop="openDiscrepancies(row)" title="Rapport d'écarts">Écarts</button>
          </div>
        </template>
      </MepsTable>
    </div>

    <div v-if="store.currentSession" class="glass-panel" style="padding: 1.5rem;">
      <div style="display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap; gap: 1rem; margin-bottom: 1rem;">
        <div>
          <h2 style="font-size: 1.3rem; margin: 0 0 0.25rem 0;">Session #{{ store.currentSession.id }}</h2>
          <div style="color: var(--text-secondary); font-size: 0.9rem; display: flex; flex-wrap: wrap; gap: 1rem;">
            <span>Entrepôt : <strong>{{ store.currentSession.warehouse_name || '-' }}</strong></span>
            <span>Date : <strong>{{ formatDate(store.currentSession.created_at) }}</strong></span>
            <span>Statut : <span :class="['badge', statusBadge[store.currentSession.status] || 'badge-warn']">{{ statusLabel[store.currentSession.status] || store.currentSession.status }}</span></span>
            <span v-if="store.currentSession.counted_by_username">Compté par : <strong>{{ store.currentSession.counted_by_username }}</strong></span>
            <span v-if="store.currentSession.approved_by_username">Approuvé par : <strong>{{ store.currentSession.approved_by_username }}</strong></span>
          </div>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button
            v-if="store.currentSession.status === 'draft'"
            class="touch-btn touch-btn-sm"
            style="background: var(--indigo);"
            @click="handleStartSession(store.currentSession.id)"
            :disabled="isProcessing"
          >Démarrer le comptage</button>
          <button
            v-if="store.currentSession.status === 'in_progress'"
            class="touch-btn touch-btn-sm"
            style="background: var(--teal);"
            @click="handleCompleteSession(store.currentSession.id)"
            :disabled="isProcessing"
          >Terminer le comptage</button>
          <button
            v-if="store.currentSession.status === 'completed'"
            class="touch-btn touch-btn-sm"
            style="background: var(--emerald);"
            @click="openApproveConfirm(store.currentSession.id)"
            :disabled="isProcessing"
          >Approuver l'inventaire</button>
          <button
            v-if="store.currentSession.status !== 'approved' && store.currentSession.status !== 'cancelled'"
            class="touch-btn touch-btn-sm"
            style="background: var(--coral);"
            @click="openCancelConfirm(store.currentSession.id)"
            :disabled="isProcessing"
          >Annuler</button>
          <button class="touch-btn touch-btn-sm touch-btn-secondary" @click="closeSession">Fermer</button>
        </div>
      </div>

      <div v-if="store.loading && !store.currentSession.items" style="padding: 1rem; text-align: center; color: var(--text-secondary);">
        Chargement des articles...
      </div>
      <div v-else-if="!store.currentSession.items || store.currentSession.items.length === 0" style="padding: 1rem; text-align: center; color: var(--text-secondary);">
        Aucun article dans cette session.
      </div>
      <MepsTable
        v-else
        :columns="[
          { key: 'ingredient_name', label: 'Ingrédient' },
          { key: 'expected_quantity', label: 'Quantité Attendue', align: 'right' },
          { key: 'actual_quantity', label: 'Quantité Réelle', align: 'right' },
          { key: 'difference', label: 'Écart', align: 'right' },
          { key: 'reason', label: 'Raison' },
          { key: 'notes', label: 'Notes' },
          ...(isEditable ? [{ key: '_actions', label: 'Actions' }] : []),
        ]"
        :rows="store.currentSession.items"
        :paginated="false"
        dense
      >
        <template #cell-ingredient_name="{ row }">
          <strong>{{ row.ingredient_name || app.ingredients.find(i => i.id === row.ingredient_id)?.name || '-' }}</strong>
        </template>
        <template #cell-expected_quantity="{ row }">
          {{ parseFloat(row.expected_quantity || 0).toFixed(2) }} {{ row.unit || '' }}
        </template>
        <template #cell-actual_quantity="{ row }">
          <template v-if="editingItem === row.id && isEditable">
            <Input v-model="editQuantity" type="number" step="any" style="width: 100px;" @keyup.enter="saveItem(row)" />
          </template>
          <template v-else>
            <span @click="startEditItem(row)" style="cursor: pointer;" :class="{ 'has-diff': parseFloat(row.difference || 0) !== 0 }">
              {{ parseFloat(row.actual_quantity || 0).toFixed(2) }}
            </span>
          </template>
        </template>
        <template #cell-difference="{ row }">
          <span :style="{ color: parseFloat(row.difference || 0) !== 0 ? 'var(--coral)' : 'var(--text-secondary)', fontWeight: parseFloat(row.difference || 0) !== 0 ? 600 : 400 }">
            {{ parseFloat(row.difference || 0) > 0 ? '+' : '' }}{{ parseFloat(row.difference || 0).toFixed(2) }}
          </span>
        </template>
        <template #cell-reason="{ row }">
          <template v-if="editingItem === row.id && isEditable">
            <Select
              v-model="editReason"
              :options="[
                { value: '', label: '--' },
                { value: 'casse', label: 'Casse' },
                { value: 'vol', label: 'Vol' },
                { value: 'erreur_réception', label: 'Erreur de réception' },
                { value: 'erreur_commande', label: 'Erreur de commande' },
                { value: 'mauvaise_conservation', label: 'Mauvaise conservation' },
                { value: 'inventaire_précédent', label: 'Erreur inventaire précédent' },
                { value: 'autre', label: 'Autre' },
              ]"
              style="width: 130px;"
            />
          </template>
          <template v-else>
            <span @click="startEditItem(row)" style="cursor: pointer; color: var(--text-secondary);">{{ row.reason || '-' }}</span>
          </template>
        </template>
        <template #cell-notes="{ row }">
          <template v-if="editingItem === row.id && isEditable">
            <Input v-model="editNotes" type="text" style="width: 120px;" placeholder="Note..." @keyup.enter="saveItem(row)" />
          </template>
          <template v-else>
            <span @click="startEditItem(row)" style="cursor: pointer; color: var(--text-secondary);">{{ row.notes || '-' }}</span>
          </template>
        </template>
        <template #cell-_actions="{ row }">
          <div style="white-space: nowrap;">
            <button class="touch-btn touch-btn-sm" style="background: var(--emerald);" @click="saveItem(row)" :disabled="isProcessing">✓</button>
            <button class="touch-btn touch-btn-sm touch-btn-secondary" @click="cancelEdit">✕</button>
          </div>
        </template>
      </MepsTable>
    </div>

    <Modal :is-open="showCreateModal" title="Nouvelle Session d'Inventaire" @close="showCreateModal = false">
      <div v-if="createError" class="alert-banner alert-banner-danger" style="margin-bottom: 1rem;">
        <span>{{ createError }}</span>
      </div>
      <FormGroup label="Entrepôt" required>
        <Select v-model="createWarehouse" :options="[
          { value: '', label: '-- Sélectionner --' },
          ...app.departments.map(d => ({ value: d.id, label: d.name })),
        ]" />
      </FormGroup>
      <FormGroup label="Notes (optionnel)">
        <Input v-model="createNotes" type="textarea" rows="3" placeholder="Notes sur cette session..." />
      </FormGroup>
      <template #footer>
        <button class="touch-btn touch-btn-secondary" @click="showCreateModal = false">Annuler</button>
        <button class="touch-btn" style="background: var(--indigo);" @click="handleCreateSession" :disabled="isProcessing">
          {{ isProcessing ? 'Création...' : 'Créer la session' }}
        </button>
      </template>
    </Modal>

    <Modal :is-open="showDiscrepanciesModal" title="Rapport d'Écarts" max-width="640px" @close="showDiscrepanciesModal = false">
      <div v-if="store.loading" style="padding: 1rem; text-align: center; color: var(--text-secondary);">Chargement...</div>
      <div v-else-if="store.discrepancies.length === 0" style="padding: 1rem; text-align: center; color: var(--text-secondary);">Aucun écart à signaler.</div>
      <MepsTable
        v-else
        :columns="[
          { key: 'ingredient_name', label: 'Ingrédient' },
          { key: 'expected_quantity', label: 'Quantité Attendue', align: 'right' },
          { key: 'actual_quantity', label: 'Quantité Réelle', align: 'right' },
          { key: 'difference', label: 'Écart', align: 'right' },
          { key: 'reason', label: 'Raison' },
        ]"
        :rows="sortedDiscrepancies"
        :paginated="false"
        dense
      >
        <template #cell-ingredient_name="{ value }">
          <strong>{{ value || '-' }}</strong>
        </template>
        <template #cell-expected_quantity="{ value }">
          {{ parseFloat(value || 0).toFixed(2) }}
        </template>
        <template #cell-actual_quantity="{ value }">
          {{ parseFloat(value || 0).toFixed(2) }}
        </template>
        <template #cell-difference="{ value }">
          <span style="color: var(--coral); font-weight: 600;">{{ parseFloat(value || 0) > 0 ? '+' : '' }}{{ parseFloat(value || 0).toFixed(2) }}</span>
        </template>
        <template #cell-reason="{ value }">
          <span style="color: var(--text-secondary);">{{ value || '-' }}</span>
        </template>
      </MepsTable>
      <template #footer>
        <button class="touch-btn" @click="showDiscrepanciesModal = false">Fermer</button>
      </template>
    </Modal>

    <ConfirmDialog
      :is-open="showApproveConfirm"
      title="Approuver l'inventaire"
      message="L'approbation va créer des ajustements et mettre à jour les niveaux de stock. Les écarts seront appliqués aux quantités actuelles. Confirmez-vous ?"
      confirm-label="Approuver"
      variant="primary"
      :loading="isProcessing"
      @confirm="confirmApprove"
      @close="showApproveConfirm = false"
      @cancel="showApproveConfirm = false"
    />

    <ConfirmDialog
      :is-open="showCancelConfirm"
      title="Annuler la session"
      message="Êtes-vous sûr de vouloir annuler cette session d'inventaire ? Cette action est irréversible."
      confirm-label="Annuler"
      variant="danger"
      :loading="isProcessing"
      @confirm="confirmCancel"
      @close="showCancelConfirm = false"
      @cancel="showCancelConfirm = false"
    />
  </PageContainer>
</template>
