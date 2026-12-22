<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSupplierStore } from '../stores/suppliers'
import { useAuthStore } from '../stores/auth'
import {
  MepsPageContainer as PageContainer,
  MepsTable,
  MepsBadge,
  MepsSkeleton,
  MepsConfirmDialog as ConfirmDialog,
  MepsInput as Input,
  MepsSelect as Select,
} from '@mepos/ui'
import { useToast } from '@mepos/composables'
import SupplierForm from '../components/suppliers/SupplierForm.vue'

const router = useRouter()
const store = useSupplierStore()
const auth = useAuthStore()

const { addToast } = useToast()

const showForm = ref(false)
const editingSupplier = ref(null)
const supplierToDelete = ref(null)
const showDeleteDialog = ref(false)
const deleteLoading = ref(false)
const showIngredientsModal = ref(false)
const ingredientsModalSupplier = ref(null)
const ingredientsModalList = ref([])
const ingredientsModalLoading = ref(false)

onMounted(() => {
  store.fetchSuppliers()
})

watch([() => store.search, () => store.statusFilter, () => store.preferredFilter, () => store.countryFilter, () => store.sortBy, () => store.sortDir, () => store.page], () => {
  store.fetchSuppliers()
})

const countries = computed(() => {
  const set = new Set(store.suppliers.map(s => s.country).filter(Boolean))
  return [...set].sort()
})

function openCreateModal() {
  editingSupplier.value = null
  showForm.value = true
}

function editSupplier(s) {
  editingSupplier.value = s
  showForm.value = true
}

function closeForm() {
  showForm.value = false
  editingSupplier.value = null
}

function onSaved() {
  closeForm()
  store.fetchSuppliers()
  addToast(editingSupplier.value ? 'Fournisseur mis à jour.' : 'Fournisseur créé.')
}

function viewDetails(id) {
  router.push(`/app/suppliers/${id}`)
}

async function viewIngredients(s) {
  ingredientsModalSupplier.value = s
  showIngredientsModal.value = true
  ingredientsModalLoading.value = true
  try {
    const data = await store.fetchSupplierIngredients(s.id)
    ingredientsModalList.value = data || []
  } catch {
    ingredientsModalList.value = []
  } finally {
    ingredientsModalLoading.value = false
  }
}

function closeIngredientsModal() {
  showIngredientsModal.value = false
  ingredientsModalSupplier.value = null
  ingredientsModalList.value = []
}

async function archiveSupplier(s) {
  try {
    await store.archiveSupplier(s.id)
    addToast(`${s.name} archivé.`)
  } catch { addToast("Erreur lors de l'archivage.", 'error') }
}

async function restoreSupplier(s) {
  try {
    await store.restoreSupplier(s.id)
    addToast(`${s.name} restauré.`)
  } catch { addToast('Erreur lors de la restauration.', 'error') }
}

function confirmDelete(s) {
  supplierToDelete.value = s
  showDeleteDialog.value = true
}

async function handleDelete() {
  if (!supplierToDelete.value) return
  deleteLoading.value = true
  try {
    await store.deleteSupplier(supplierToDelete.value.id)
    addToast('Fournisseur supprimé.')
    showDeleteDialog.value = false
    supplierToDelete.value = null
  } catch (err) {
    addToast(err.message || 'Erreur lors de la suppression.', 'error')
  } finally {
    deleteLoading.value = false
  }
}

function rowActions(s) {
  return [
    { key: 'edit', label: 'Modifier', icon: 'edit', hidden: auth.isCook },
    { key: 'archive', label: s.status === 'archived' ? 'Restaurer' : 'Archiver', icon: s.status === 'archived' ? 'restore' : 'archive', hidden: auth.isCook },
    { key: 'ingredients', label: 'Voir ingrédients', icon: 'list' },
    { key: 'details', label: 'Détails', icon: 'eye' },
    { key: 'delete', label: 'Supprimer', icon: 'trash', danger: true, hidden: !auth.isAdmin },
  ]
}

function handleRowAction(key, s) {
  if (key === 'edit') editSupplier(s)
  else if (key === 'archive') s.status === 'archived' ? restoreSupplier(s) : archiveSupplier(s)
  else if (key === 'ingredients') viewIngredients(s)
  else if (key === 'details') viewDetails(s.id)
  else if (key === 'delete') confirmDelete(s)
}
</script>

<template>
  <PageContainer title="Fournisseurs" subtitle="Gérez vos fournisseurs">
    <template #actions>
      <button class="touch-btn" @click="openCreateModal" v-if="!auth.isCook">+ Nouveau Fournisseur</button>
    </template>
  </PageContainer>

  <div class="table-search-bar" style="padding: 0 1.25rem;">
    <Input
      v-model="store.search"
      placeholder="Rechercher un fournisseur..."
    />
    <span v-if="store.search" class="search-clear-btn" @click="store.search = ''">&times;</span>
  </div>

  <div class="dept-filter-section" style="padding: 0 1.25rem;">
    <Select
      v-model="store.statusFilter"
      :options="[
        { value: '', label: 'Tous les statuts' },
        { value: 'active', label: 'Actif' },
        { value: 'archived', label: 'Archivé' },
      ]"
      style="width: auto;"
    />
    <Select
      v-model="store.preferredFilter"
      :options="[
        { value: '', label: 'Tous' },
        { value: 'true', label: 'Préféré' },
        { value: 'false', label: 'Non préféré' },
      ]"
      style="width: auto;"
    />
    <Select
      v-model="store.countryFilter"
      :options="[
        { value: '', label: 'Tous pays' },
        ...countries.map(c => ({ value: c, label: c })),
      ]"
      style="width: auto;"
    />
  </div>

  <MepsTable
    :columns="[
      { key: 'name', label: 'Fournisseur', sortable: true, sortField: 'name' },
      { key: 'contact_person', label: 'Contact', sortable: true },
      { key: 'phone', label: 'Téléphone' },
      { key: 'email', label: 'Email' },
      { key: 'city', label: 'Ville' },
      { key: 'preferred', label: 'Préféré', width: '100px' },
      { key: 'status', label: 'Statut', sortable: true, width: '100px' },
      { key: 'ingredients_count', label: 'Ingrédients', width: '100px', align: 'center' },
      { key: '_actions', label: 'Actions', width: '60px', actions: rowActions },
    ]"
    :rows="store.paginatedSuppliers"
    :loading="store.loading"
    :paginated="true"
    :server-pagination="true"
    :current-page="store.page"
    :total-pages="store.totalPages"
    :total-items="store.total"
    :server-sort="true"
    :sort-field="store.sortBy"
    :sort-order="store.sortDir"
    hoverable
    @sort="({ field, order }) => { store.sortBy = field; store.sortDir = order }"
    @page-change="(p) => store.page = p"
    @action="({ action, row }) => handleRowAction(action, row)"
    @row-click="(row) => viewDetails(row.id)"
  >
    <template #cell-name="{ row }">
      <strong style="color: var(--text-primary);">{{ row.name }}</strong>
      <br><small style="color: var(--text-muted);">{{ row.company_name || '' }}</small>
    </template>

    <template #cell-contact_person="{ value }">
      {{ value || '—' }}
    </template>

    <template #cell-phone="{ value }">
      {{ value || '—' }}
    </template>

    <template #cell-email="{ value }">
      {{ value || '—' }}
    </template>

    <template #cell-city="{ value }">
      {{ value || '—' }}
    </template>

    <template #cell-preferred="{ row }">
      <MepsBadge v-if="row.preferred" variant="success">Préféré</MepsBadge>
    </template>

    <template #cell-status="{ row }">
      <MepsBadge :variant="row.status === 'active' ? 'success' : 'warn'">
        {{ row.status === 'active' ? 'Actif' : 'Archivé' }}
      </MepsBadge>
    </template>

    <template #cell-ingredients_count="{ value }">
      {{ value || 0 }}
    </template>
  </MepsTable>

  <SupplierForm :is-open="showForm" :supplier="editingSupplier" @close="closeForm" @saved="onSaved" />

  <ConfirmDialog
    :is-open="showDeleteDialog"
    title="Supprimer le fournisseur"
    :message="`Êtes-vous sûr de vouloir supprimer '${supplierToDelete?.name}' ? Cette action est irréversible.`"
    confirm-label="Supprimer"
    variant="danger"
    :loading="deleteLoading"
    @confirm="handleDelete"
    @cancel="showDeleteDialog = false; supplierToDelete = null"
    @close="showDeleteDialog = false; supplierToDelete = null"
  />

  <Teleport to="body">
    <div v-if="showIngredientsModal" class="ingredients-modal-overlay" @click.self="closeIngredientsModal">
      <div class="ingredients-modal">
        <div class="ingredients-modal-header">
          <h3>Ingrédients — {{ ingredientsModalSupplier?.name }}</h3>
          <button class="modal-close-btn" @click="closeIngredientsModal">&times;</button>
        </div>
        <div class="ingredients-modal-body">
          <MepsTable
            v-if="!ingredientsModalLoading && ingredientsModalList.length"
            :columns="[
              { key: 'name', label: 'Ingrédient' },
              { key: 'unit', label: 'Unité' },
              { key: 'purchase_price_per_unit', label: 'Prix unitaire', formatter: (v) => parseFloat(v).toFixed(3) + ' TND' },
              { key: 'alert_threshold', label: 'Seuil alerte' },
            ]"
            :rows="ingredientsModalList"
            :paginated="false"
            dense
          >
            <template #cell-name="{ value }">
              <strong style="color: var(--text-primary);">{{ value }}</strong>
            </template>
          </MepsTable>
          <template v-if="ingredientsModalLoading">
            <MepsSkeleton
              v-for="n in 4"
              :key="n"
              style="height: 36px; margin-bottom: 8px; border-radius: var(--radius-sm);"
            />
          </template>
          <p v-if="!ingredientsModalLoading && !ingredientsModalList.length" style="color: var(--text-muted); padding: 1rem; text-align: center;">
            Aucun ingrédient lié à ce fournisseur.
          </p>
        </div>
      </div>
    </div>
  </Teleport>
</template>
