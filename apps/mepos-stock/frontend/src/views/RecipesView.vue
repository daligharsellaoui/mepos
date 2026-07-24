<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import { api } from '../api'
import { MepsPageContainer as PageContainer, MepsEmptyState as EmptyState, MepsTable, MepsFormGroup as FormGroup, MepsInput as Input } from '@mepos/ui'

const auth = useAuthStore()

const recipes = ref([])
const isLoading = ref(true)
const search = ref('')
const page = ref(1)
const perPage = 10
const showForm = ref(false)
const editingRecipe = ref(null)
const form = ref({ name: '', sale_price: '' })
const saving = ref(false)
const error = ref('')
const detailRecipe = ref(null)

const filtered = computed(() => {
  let list = recipes.value
  if (search.value) {
    const q = search.value.toLowerCase()
    list = list.filter(r => r.name.toLowerCase().includes(q))
  }
  return list
})

onMounted(() => fetchRecipes())

async function fetchRecipes() {
  isLoading.value = true
  try {
    const res = await api.getRecipes()
    if (res.data.status === 'success') {
      recipes.value = res.data.data || []
    }
  } catch (err) {
    console.error('[Recipes] fetch error:', err)
  }
  finally { isLoading.value = false }
}

function openCreate() {
  editingRecipe.value = null
  form.value = { name: '', sale_price: '' }
  error.value = ''
  showForm.value = true
}

function openEdit(recipe) {
  editingRecipe.value = recipe
  form.value = { name: recipe.name, sale_price: recipe.sale_price }
  error.value = ''
  showForm.value = true
}

async function saveRecipe() {
  if (!form.value.name.trim()) {
    error.value = 'Le nom de la recette est requis.'
    return
  }
  saving.value = true
  error.value = ''
  try {
    const payload = { name: form.value.name.trim(), sale_price: parseFloat(form.value.sale_price) || 0 }
    if (editingRecipe.value) {
      await api.updateRecipe(editingRecipe.value.id, payload)
    } else {
      await api.createRecipe(payload)
    }
    showForm.value = false
    await fetchRecipes()
  } catch (err) {
    console.error('[Recipes] save error:', err)
    error.value = err?.response?.data?.message || "Erreur lors de l'enregistrement."
  }
  finally { saving.value = false }
}

function showDetail(recipe) {
  detailRecipe.value = recipe
}
</script>

<template>
  <PageContainer title="Gestion des Recettes" subtitle="Créez, modifiez et consultez toutes les recettes.">
    <template #actions>
      <button v-if="auth.user?.role !== 'cook'" class="touch-btn touch-btn-primary" @click="openCreate">
        + Nouvelle Recette
      </button>
    </template>

    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <!-- Search + count -->
      <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap;">
        <Input v-model="search" placeholder="Rechercher une recette..." style="flex: 1; min-width: 200px;" />
        <span style="font-size: 0.85rem; color: var(--text-secondary);">{{ filtered.length }} recette(s)</span>
      </div>

      <!-- Loading -->
      <div v-if="isLoading" style="display: flex; justify-content: center; padding: 3rem;">
        <div class="spinner" />
      </div>

      <!-- Empty -->
      <template v-else-if="filtered.length === 0">
        <EmptyState title="Aucune recette" description="Créez votre première recette avec le bouton ci-dessus." />
      </template>

      <!-- Table -->
      <MepsTable
        v-else
        :columns="[
          { key: 'name', label: 'Nom' },
          { key: 'sale_price', label: 'Prix de vente', align: 'right' },
          { key: 'ingredients', label: 'Ingrédients', align: 'center' },
          { key: 'actions', label: 'Actions', width: '200px' },
        ]"
        :rows="filtered"
        :paginated="true"
        :page-size="perPage"
        dense
        hoverable
        @page-change="(p) => page = p"
      >
        <template #cell-name="{ value }">
          <strong>{{ value }}</strong>
        </template>

        <template #cell-sale_price="{ value }">
          {{ parseFloat(value || 0).toFixed(3) }} TND
        </template>

        <template #cell-ingredients="{ row }">
          {{ row.ingredients?.length || 0 }} ingrédient(s)
        </template>

        <template #cell-actions="{ row }">
          <div style="display: flex; gap: 0.5rem;">
            <button class="touch-btn touch-btn-secondary" style="padding: 0.35rem 1rem; font-size: 0.8rem; display: flex; align-items: center; gap: 0.35rem;" @click="showDetail(row)">
              Détails
            </button>
            <button v-if="auth.user?.role !== 'cook'" class="touch-btn touch-btn-secondary" style="padding: 0.35rem 1rem; font-size: 0.8rem; display: flex; align-items: center; gap: 0.35rem;" @click="openEdit(row)">
              Modifier
            </button>
          </div>
        </template>
      </MepsTable>
    </div>

    <!-- Recipe Form Modal -->
    <Teleport to="body">
      <div v-if="showForm" class="modal-overlay" @click.self="showForm = false">
        <div class="glass-panel modal-content" style="max-width: 480px;">
          <div class="modal-header">
            <h3 class="modal-title">{{ editingRecipe ? 'Modifier la recette' : 'Nouvelle recette' }}</h3>
            <button class="btn-close" @click="showForm = false">&times;</button>
          </div>
          <div class="modal-body-scroll" style="display: flex; flex-direction: column; gap: 1rem;">
            <div v-if="error" style="padding: 0.75rem; background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); border-radius: 8px; color: #fca5a5; font-size: 0.85rem;">
              {{ error }}
            </div>
            <FormGroup label="Nom de la recette">
              <Input v-model="form.name" placeholder="Ex: Pizza Margherita" />
            </FormGroup>
            <FormGroup label="Prix de vente (TND)">
              <Input v-model="form.sale_price" type="number" step="0.001" min="0" placeholder="0.000" />
            </FormGroup>
          </div>
          <div class="modal-footer">
            <button class="touch-btn touch-btn-secondary" @click="showForm = false">Annuler</button>
            <button class="touch-btn" :disabled="saving" @click="saveRecipe">
              {{ saving ? 'Enregistrement...' : (editingRecipe ? 'Modifier' : 'Créer') }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Recipe Detail Modal -->
    <Teleport to="body">
      <div v-if="detailRecipe" class="modal-overlay" @click.self="detailRecipe = null">
        <div class="glass-panel modal-content" style="max-width: 520px;">
          <div class="modal-header">
            <h3 class="modal-title">{{ detailRecipe.name }}</h3>
            <button class="btn-close" @click="detailRecipe = null">&times;</button>
          </div>
          <div class="modal-body-scroll" style="display: flex; flex-direction: column; gap: 1rem;">
            <div style="display: flex; gap: 1.5rem; font-size: 0.9rem; flex-wrap: wrap;">
              <span style="color: var(--text-secondary);">Prix de vente : <strong style="color: var(--emerald);">{{ parseFloat(detailRecipe.sale_price || 0).toFixed(3) }} TND</strong></span>
              <span style="color: var(--text-secondary);">Ingrédients : <strong>{{ detailRecipe.ingredients?.length || 0 }}</strong></span>
            </div>
            <div v-if="!detailRecipe.ingredients || detailRecipe.ingredients.length === 0" style="text-align: center; padding: 2rem; color: var(--text-muted);">
              Aucun ingrédient configuré pour cette recette.
            </div>
            <MepsTable
              v-else
              :columns="[
                { key: 'name', label: 'Ingrédient' },
                { key: 'quantity_needed', label: 'Quantité', align: 'right' },
                { key: 'unit', label: 'Unité' },
              ]"
              :rows="detailRecipe.ingredients"
              :paginated="false"
              dense
            >
              <template #cell-name="{ row }">
                {{ row.name || row.ingredient_name || `#${row.ingredient_id}` }}
              </template>
              <template #cell-quantity_needed="{ value }">
                {{ parseFloat(value).toFixed(2) }}
              </template>
              <template #cell-unit="{ value }">
                {{ value || '—' }}
              </template>
            </MepsTable>
          </div>
          <div class="modal-footer">
            <button class="touch-btn touch-btn-secondary" @click="detailRecipe = null">Fermer</button>
            <button v-if="auth.user?.role !== 'cook'" class="touch-btn" @click="openEdit(detailRecipe); detailRecipe = null">
              Modifier
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </PageContainer>
</template>
