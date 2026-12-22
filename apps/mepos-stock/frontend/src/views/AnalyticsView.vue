<script setup>
import { ref, computed, onMounted, inject } from 'vue'
import { useAppStore } from '../stores/app'
import { api } from '../api'
import {
  MepsPageContainer as PageContainer,
  MepsTable,
  MepsBadge,
  MepsFormGroup as FormGroup,
  MepsInput as Input,
  MepsSelect as Select,
} from '@mepos/ui'

const addToast = inject('addToast', () => {})
const app = useAppStore()

const activeTab = ref('variance')
const isLoading = ref(false)

// ── Variance State ──
const selectedDept = ref('')
const thresholdPct = ref(3)
const varianceData = ref({ summary: {}, items: [] })

// ── Margins State ──
const targetMaxCostPct = ref(35)
const marginsData = ref({ summary: {}, recipes: [] })

// ── POS Anomalies State ──
const anomaliesData = ref({ summary: {}, cancelled_orders: [], refunded_payments: [] })

// ── Z-Report / Sales File Import State ──
const importDeptId = ref('')
const importConnectorType = ref('csv_z_report')
const importFile = ref(null)
const isImporting = ref(false)
const importResult = ref(null)

const departmentOptions = computed(() => [
  { value: '', label: 'Tous les dépôts' },
  ...(app.departments || []).map(d => ({ value: String(d.id), label: d.name })),
])

const isolatedDepartmentOptions = computed(() =>
  (app.departments || [])
    .filter(d => d.stock_type === 'isolated')
    .map(d => ({ value: String(d.id), label: d.name }))
)

async function loadVariance() {
  isLoading.value = true
  try {
    const params = { threshold_pct: thresholdPct.value || 3 }
    if (selectedDept.value) params.department_id = selectedDept.value
    const { data: res } = await api.getVarianceReport(params)
    if (res.status === 'success') varianceData.value = res.data
  } catch (err) {
    console.error('[Analytics] Variance error:', err)
  } finally {
    isLoading.value = false
  }
}

async function loadMargins() {
  isLoading.value = true
  try {
    const { data: res } = await api.getRecipeMargins({ target_max_cost_pct: targetMaxCostPct.value || 35 })
    if (res.status === 'success') marginsData.value = res.data
  } catch (err) {
    console.error('[Analytics] Margins error:', err)
  } finally {
    isLoading.value = false
  }
}

async function loadAnomalies() {
  isLoading.value = true
  try {
    const { data: res } = await api.getPosAnomalies()
    if (res.status === 'success') anomaliesData.value = res.data
  } catch (err) {
    console.error('[Analytics] Anomalies error:', err)
  } finally {
    isLoading.value = false
  }
}

function handleFileChange(event) {
  importFile.value = event.target.files?.[0] || null
}

async function submitZReportImport() {
  if (!importFile.value || !importDeptId.value) {
    addToast({ type: 'error', title: 'Champs requis', message: 'Sélectionnez un dépôt et un fichier CSV/XLSX.' })
    return
  }
  isImporting.value = true
  importResult.value = null
  try {
    const formData = new FormData()
    formData.append('file', importFile.value)
    formData.append('department_id', importDeptId.value)
    formData.append('connector_type', importConnectorType.value || 'csv_z_report')

    const { data: res } = await api.importSalesFile(formData)
    importResult.value = res
    addToast({
      type: 'success',
      title: 'Import ventes terminé',
      message: `${res.synced_tickets_count} ticket(s) déduits, ${res.queued_pending_count || 0} ligne(s) en attente de mapping.`,
    })
  } catch (err) {
    addToast({
      type: 'error',
      title: 'Erreur d\'import',
      message: err?.response?.data?.message || 'Impossible de traiter le fichier.',
    })
  } finally {
    isImporting.value = false
  }
}

function switchTab(tab) {
  activeTab.value = tab
  if (tab === 'variance') loadVariance()
  else if (tab === 'margins') loadMargins()
  else if (tab === 'anomalies') loadAnomalies()
}

onMounted(async () => {
  await loadVariance()
  if (!importDeptId.value && isolatedDepartmentOptions.value.length > 0) {
    importDeptId.value = isolatedDepartmentOptions.value[0].value
  }
})
</script>

<template>
  <PageContainer
    title="📊 Écarts, Marges & Import POS"
    subtitle="Surveillez le manque à gagner, le Food/Beverage Cost % et importez les ventes d'une caisse tierce."
  >
    <!-- Navigation Tabs -->
    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; border-bottom: 1px solid var(--border-color); padding-bottom: 0.75rem; margin-bottom: 1.5rem;">
      <button
        v-for="tab in [
          { id: 'variance', label: '⚖️ Écarts Théo / Réel' },
          { id: 'margins', label: '💰 Food Cost % & Marges' },
          { id: 'anomalies', label: '🚨 Anomalies Caisse' },
          { id: 'import', label: '📥 Import Rapport Z / CSV' },
        ]"
        :key="tab.id"
        :class="['touch-btn', activeTab === tab.id ? 'touch-btn-primary' : 'touch-btn-secondary']"
        style="min-height: 38px; padding: 0.45rem 1rem; font-size: 0.88rem;"
        @click="switchTab(tab.id)"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- TAB 1: VARIANCE -->
    <div v-if="activeTab === 'variance'" style="display: flex; flex-direction: column; gap: 1.25rem;">
      <div class="glass-panel" style="padding: 1.25rem; display: flex; gap: 1rem; flex-wrap: wrap; align-items: flex-end;">
        <FormGroup label="Dépôt / Point de vente" style="min-width: 220px;">
          <Select v-model="selectedDept" :options="departmentOptions" />
        </FormGroup>
        <FormGroup label="Seuil d'alerte (%)" style="width: 150px;">
          <Input v-model="thresholdPct" type="number" step="0.5" min="0" />
        </FormGroup>
        <button class="touch-btn touch-btn-primary" style="min-height: 40px;" :disabled="isLoading" @click="loadVariance">
          {{ isLoading ? 'Calcul...' : 'Actualiser' }}
        </button>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem;">
        <div class="glass-panel" style="padding: 1rem;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Conso Théorique Valorisée</div>
          <div style="font-size: 1.4rem; font-weight: 700;">{{ (varianceData.summary?.total_theoretical_cost || 0).toFixed(2) }} DT</div>
        </div>
        <div class="glass-panel" style="padding: 1rem; border-left: 3px solid #f59e0b;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Perte Coût Matière</div>
          <div style="font-size: 1.4rem; font-weight: 700; color: #f59e0b;">{{ (varianceData.summary?.total_cost_loss || 0).toFixed(2) }} DT</div>
        </div>
        <div class="glass-panel" style="padding: 1rem; border-left: 3px solid #ef4444;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Manque à Gagner (Ventes)</div>
          <div style="font-size: 1.4rem; font-weight: 700; color: #ef4444;">{{ (varianceData.summary?.total_opportunity_loss || 0).toFixed(2) }} DT</div>
        </div>
        <div class="glass-panel" style="padding: 1rem;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Alertes Écart (&ge; {{ thresholdPct }}%)</div>
          <div style="font-size: 1.4rem; font-weight: 700;">{{ varianceData.summary?.alert_count || 0 }}</div>
        </div>
      </div>

      <div class="glass-panel" style="padding: 1.25rem;">
        <MepsTable
          :columns="[
            { key: 'ingredient_name', label: 'Ingrédient' },
            { key: 'theoretical_qty', label: 'Théo POS', align: 'right' },
            { key: 'declared_loss_qty', label: 'Pertes décl.', align: 'right' },
            { key: 'unexplained_variance_qty', label: 'Écart inexpl.', align: 'right' },
            { key: 'variance_pct', label: 'Écart %', align: 'right' },
            { key: 'cost_loss', label: 'Coût perdu', align: 'right' },
            { key: 'opportunity_loss', label: 'Manque à gagner', align: 'right' },
            { key: 'is_alert', label: 'Statut', width: '100px' },
          ]"
          :rows="varianceData.items || []"
          :paginated="true"
          :page-size="12"
          hoverable
          dense
        >
          <template #cell-theoretical_qty="{ row }">{{ row.theoretical_qty }} {{ row.unit }}</template>
          <template #cell-declared_loss_qty="{ row }">{{ row.declared_loss_qty }} {{ row.unit }}</template>
          <template #cell-unexplained_variance_qty="{ row }">
            <strong :style="{ color: row.unexplained_variance_qty > 0 ? '#ef4444' : 'inherit' }">{{ row.unexplained_variance_qty }} {{ row.unit }}</strong>
          </template>
          <template #cell-variance_pct="{ value }">{{ value }}%</template>
          <template #cell-cost_loss="{ value }">{{ value.toFixed(2) }} DT</template>
          <template #cell-opportunity_loss="{ value }"><strong>{{ value.toFixed(2) }} DT</strong></template>
          <template #cell-is_alert="{ value }">
            <MepsBadge :variant="value ? 'danger' : 'success'">{{ value ? 'Alerte' : 'Normal' }}</MepsBadge>
          </template>
        </MepsTable>
      </div>
    </div>

    <!-- TAB 2: MARGINS -->
    <div v-if="activeTab === 'margins'" style="display: flex; flex-direction: column; gap: 1.25rem;">
      <div class="glass-panel" style="padding: 1.25rem; display: flex; gap: 1rem; flex-wrap: wrap; align-items: flex-end;">
        <FormGroup label="Objectif Food Cost max (%)" style="width: 210px;">
          <Input v-model="targetMaxCostPct" type="number" step="1" min="1" max="100" />
        </FormGroup>
        <button class="touch-btn touch-btn-primary" style="min-height: 40px;" :disabled="isLoading" @click="loadMargins">
          {{ isLoading ? 'Calcul...' : 'Recalculer les marges' }}
        </button>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem;">
        <div class="glass-panel" style="padding: 1rem;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Recettes analysées</div>
          <div style="font-size: 1.4rem; font-weight: 700;">{{ marginsData.summary?.total_recipes || 0 }}</div>
        </div>
        <div class="glass-panel" style="padding: 1rem;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Food Cost Moyen</div>
          <div style="font-size: 1.4rem; font-weight: 700;">{{ marginsData.summary?.avg_food_cost_pct || 0 }}%</div>
        </div>
        <div class="glass-panel" style="padding: 1rem; border-left: 3px solid #ef4444;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Recettes hors objectif</div>
          <div style="font-size: 1.4rem; font-weight: 700; color: #ef4444;">{{ marginsData.summary?.margin_alerts_count || 0 }}</div>
        </div>
      </div>

      <div class="glass-panel" style="padding: 1.25rem;">
        <MepsTable
          :columns="[
            { key: 'name', label: 'Recette' },
            { key: 'sale_price', label: 'Prix vente', align: 'right' },
            { key: 'recipe_cost', label: 'Coût matière', align: 'right' },
            { key: 'gross_margin', label: 'Marge brute', align: 'right' },
            { key: 'food_cost_pct', label: 'Food Cost %', align: 'right' },
            { key: 'is_margin_alert', label: 'Statut', width: '110px' },
          ]"
          :rows="marginsData.recipes || []"
          :paginated="true"
          :page-size="12"
          hoverable
          dense
        >
          <template #cell-sale_price="{ value }">{{ value.toFixed(2) }} DT</template>
          <template #cell-recipe_cost="{ value }">{{ value.toFixed(2) }} DT</template>
          <template #cell-gross_margin="{ value }"><strong>{{ value.toFixed(2) }} DT</strong></template>
          <template #cell-food_cost_pct="{ row }">
            <strong :style="{ color: row.is_margin_alert ? '#ef4444' : '#10b981' }">{{ row.food_cost_pct }}%</strong>
          </template>
          <template #cell-is_margin_alert="{ value }">
            <MepsBadge :variant="value ? 'danger' : 'success'">{{ value ? 'Marge faible' : 'OK' }}</MepsBadge>
          </template>
        </MepsTable>
      </div>
    </div>

    <!-- TAB 3: POS ANOMALIES -->
    <div v-if="activeTab === 'anomalies'" style="display: flex; flex-direction: column; gap: 1.25rem;">
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem;">
        <div class="glass-panel" style="padding: 1rem;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Commandes annulées</div>
          <div style="font-size: 1.4rem; font-weight: 700;">{{ anomaliesData.summary?.cancelled_orders_count || 0 }}</div>
          <div style="font-size: 0.8rem; color: var(--text-secondary);">{{ (anomaliesData.summary?.cancelled_orders_total || 0).toFixed(2) }} DT</div>
        </div>
        <div class="glass-panel" style="padding: 1rem; border-left: 3px solid #f59e0b;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Paiements remboursés</div>
          <div style="font-size: 1.4rem; font-weight: 700; color: #f59e0b;">{{ anomaliesData.summary?.refunded_payments_count || 0 }}</div>
          <div style="font-size: 0.8rem; color: var(--text-secondary);">{{ (anomaliesData.summary?.refunded_payments_total || 0).toFixed(2) }} DT</div>
        </div>
        <div class="glass-panel" style="padding: 1rem; border-left: 3px solid #ef4444;">
          <div style="font-size: 0.8rem; color: var(--text-secondary);">Restitutions après prépa</div>
          <div style="font-size: 1.4rem; font-weight: 700; color: #ef4444;">{{ anomaliesData.summary?.post_prep_reversals_count || 0 }}</div>
        </div>
      </div>
    </div>

    <!-- TAB 4: IMPORT Z-REPORT -->
    <div v-if="activeTab === 'import'" class="glass-panel" style="padding: 1.75rem; max-width: 680px;">
      <h2 style="font-size: 1.2rem; margin-bottom: 0.5rem;">📥 Importer un export ventes / Rapport Z (Caisse tierce)</h2>
      <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 1.25rem;">
        Importez un fichier <code>.csv</code>, <code>.xlsx</code> ou <code>.xls</code> généré par n'importe quelle caisse tactile, même sans accès à son code ou sa base de données. Les articles non mappés seront automatiquement mis en file de rejeu.
      </p>

      <div style="display: flex; flex-direction: column; gap: 1rem;">
        <FormGroup label="Dépôt / Point de consommation *" required>
          <Select v-model="importDeptId" :options="isolatedDepartmentOptions" />
        </FormGroup>
        <FormGroup label="Type de connecteur">
          <Input v-model="importConnectorType" placeholder="csv_z_report" />
        </FormGroup>
        <FormGroup label="Fichier ventes (CSV, XLSX, XLS) *" required>
          <input type="file" accept=".csv,.xlsx,.xls" @change="handleFileChange" />
        </FormGroup>

        <button class="touch-btn touch-btn-primary" :disabled="isImporting" @click="submitZReportImport">
          {{ isImporting ? 'Synchronisation en cours...' : 'Importer et déduire les stocks' }}
        </button>

        <div v-if="importResult" style="padding: 1rem; border-radius: 8px; background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.35);">
          <div><strong>Tickets traités :</strong> {{ importResult.parsed_tickets_count }} (synchronisés : {{ importResult.synced_tickets_count }})</div>
          <div><strong>Lignes en attente de mapping :</strong> {{ importResult.queued_pending_count || 0 }}</div>
          <div v-if="importResult.unmapped_products?.length">
            <strong>Produits non mappés détectés :</strong> {{ importResult.unmapped_products.join(', ') }}
          </div>
        </div>
      </div>
    </div>
  </PageContainer>
</template>
