<script setup>
import { ref, computed, onMounted } from 'vue'
import { posApi } from '../services/api'
import { MepsFormGroup as FormGroup, MepsInput as Input } from '@mepos/ui'

const registerOpen = ref(true)
const payments = ref([])
const summary = ref({ total_sales: 0, cash_total: 0, card_total: 0, mobile_total: 0, transaction_count: 0 })
const showOpenModal = ref(false)
const closeConfirm = ref(false)
const cashCount = ref({ bills100: 0, bills50: 0, bills20: 0, bills10: 0, bills5: 0, coins2: 0, coins1: 0, coins0_5: 0, coins0_2: 0 })
const drawerVisible = ref(false)
const startingCash = ref(500)
const error = ref(null)

onMounted(async () => {
  await fetchData()
})

async function fetchData() {
  try {
    const [payRes, sumRes] = await Promise.all([posApi.getPayments(), posApi.getRegisterSummary()])
    if (payRes.status === 'success') payments.value = payRes.data
    if (sumRes.status === 'success') summary.value = sumRes.data
    error.value = null
  } catch (err) {
    console.error('RegisterPage fetch error:', err)
    error.value = 'Impossible de charger les données de caisse. Vérifiez votre connexion.'
  }
}

const totalCash = computed(() => Number(summary.value.cash_total || 0))
const totalCard = computed(() => Number(summary.value.card_total || 0))
const totalMobile = computed(() => Number(summary.value.mobile_total || 0))
const totalSales = computed(() => Number(summary.value.total_sales || 0))
const expectedCash = computed(() => startingCash.value + totalCash.value)

const countedTotal = computed(() => {
  const c = cashCount.value
  return c.bills100 * 100 + c.bills50 * 50 + c.bills20 * 20 + c.bills10 * 10 + c.bills5 * 5 +
    c.coins2 * 2 + c.coins1 * 1 + c.coins0_5 * 0.5 + c.coins0_2 * 0.2
})

const difference = computed(() => drawerVisible.value ? countedTotal.value - expectedCash.value : 0)

function formatPrice(price) {
  return Number(price).toFixed(3).replace('.', ',') + ' TND'
}

function methodLabel(method) {
  return { cash: '💵 Espèces', card: '💳 Carte', mobile: '📱 Mobile' }[method] || method
}

function openRegister() { registerOpen.value = true; showOpenModal.value = false }
function confirmClose() { registerOpen.value = false; closeConfirm.value = false; drawerVisible.value = false }
</script>

<template>
  <div>
    <div v-if="error" class="alert-banner alert-banner-danger" style="margin-bottom: 1rem;">
      {{ error }}
    </div>
    <div class="view-title-section">
      <h1 class="view-title">Caisse</h1>
      <div class="register-status" @click="registerOpen ? closeConfirm = true : showOpenModal = true">
        <span :class="['register-status-dot', registerOpen ? 'online' : 'offline']" />
        <span>{{ registerOpen ? 'Caisse ouverte' : 'Caisse fermée' }}</span>
      </div>
    </div>
    <div class="metrics-grid">
      <div class="metric-card"><div class="metric-title">Total des ventes</div><div class="metric-value">{{ formatPrice(totalSales) }}</div><div class="metric-desc">{{ summary.transaction_count || 0 }} transactions</div></div>
      <div class="metric-card"><div class="metric-title">Espèces</div><div class="metric-value" style="color: var(--emerald);">{{ formatPrice(totalCash) }}</div></div>
      <div class="metric-card"><div class="metric-title">Carte</div><div class="metric-value" style="color: var(--blue);">{{ formatPrice(totalCard) }}</div></div>
      <div class="metric-card"><div class="metric-title">Mobile</div><div class="metric-value" style="color: var(--purple);">{{ formatPrice(totalMobile) }}</div></div>
    </div>
    <div class="register-controls">
      <div class="register-info">
        <div class="register-info-row"><span>Fonds de caisse</span><span class="register-info-value">{{ formatPrice(startingCash) }}</span></div>
        <div class="register-info-row"><span>Espèces attendues</span><span class="register-info-value">{{ formatPrice(expectedCash) }}</span></div>
      </div>
      <div class="register-actions">
        <button class="touch-btn" :disabled="!registerOpen" @click="drawerVisible = !drawerVisible">🔓 Comptage</button>
        <button class="touch-btn touch-btn-secondary" @click="registerOpen ? closeConfirm = true : showOpenModal = true">
          {{ registerOpen ? '🔒 Fermer' : '🔓 Ouvrir' }}
        </button>
      </div>
    </div>
    <div v-if="drawerVisible" class="glass-panel" style="padding: 1.5rem; margin-bottom: 1.5rem;">
      <h3 style="font-size: 1rem; font-weight: 700; margin-bottom: 1rem; color: var(--text-primary);">Comptage Tiroir-Caisse</h3>
      <div class="cash-count-grid">
        <FormGroup label="Billets 100 TND"><Input v-model.number="cashCount.bills100" type="number" min="0" placeholder="0" /></FormGroup>
        <FormGroup label="Billets 50 TND"><Input v-model.number="cashCount.bills50" type="number" min="0" placeholder="0" /></FormGroup>
        <FormGroup label="Billets 20 TND"><Input v-model.number="cashCount.bills20" type="number" min="0" placeholder="0" /></FormGroup>
        <FormGroup label="Billets 10 TND"><Input v-model.number="cashCount.bills10" type="number" min="0" placeholder="0" /></FormGroup>
        <FormGroup label="Billets 5 TND"><Input v-model.number="cashCount.bills5" type="number" min="0" placeholder="0" /></FormGroup>
        <FormGroup label="Pièces 2 TND"><Input v-model.number="cashCount.coins2" type="number" min="0" placeholder="0" /></FormGroup>
        <FormGroup label="Pièces 1 TND"><Input v-model.number="cashCount.coins1" type="number" min="0" placeholder="0" /></FormGroup>
        <FormGroup label="Pièces 0,500 TND"><Input v-model.number="cashCount.coins0_5" type="number" min="0" placeholder="0" /></FormGroup>
      </div>
      <div class="cash-result">
        <div class="cash-result-row"><span>Total compté</span><span class="cash-result-amount">{{ formatPrice(countedTotal) }}</span></div>
        <div class="cash-result-row"><span>Attendu</span><span class="cash-result-amount">{{ formatPrice(expectedCash) }}</span></div>
        <div :class="['cash-result-row', 'cash-diff', { positive: difference >= 0, negative: difference < 0 }]">
          <span>Différence</span><span class="cash-result-amount">{{ difference >= 0 ? '+' : '' }}{{ formatPrice(difference) }}</span>
        </div>
      </div>
    </div>
    <div class="table-wrapper">
      <table class="mepos-table">
        <thead><tr><th>Heure</th><th>Méthode</th><th>Montant</th></tr></thead>
        <tbody>
          <tr v-for="p in payments" :key="p.id">
            <td>{{ new Date(p.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) }}</td>
            <td>{{ methodLabel(p.method) }}</td>
            <td class="cell-cost">{{ formatPrice(p.amount) }}</td>
          </tr>
          <tr v-if="payments.length === 0"><td colspan="3"><div class="empty-state" style="padding: 2rem;"><div class="empty-state-icon">💳</div><div class="empty-state-title">Aucune transaction</div><div class="empty-state-desc">Les paiements apparaîtront ici.</div></div></td></tr>
        </tbody>
      </table>
    </div>
    <div v-if="closeConfirm" class="modal-overlay" @click.self="closeConfirm = false">
      <div class="modal-content" style="max-width: 380px;">
        <div class="modal-header"><h3 class="modal-title">Fermer la caisse</h3><button class="btn-close" @click="closeConfirm = false">×</button></div>
        <p style="color: var(--text-secondary); font-size: 0.9rem;">Voulez-vous vraiment fermer la caisse ?</p>
        <div class="modal-footer"><button class="touch-btn touch-btn-secondary" @click="closeConfirm = false">Annuler</button><button class="touch-btn touch-btn-danger" @click="confirmClose">Fermer</button></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.register-status { display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; font-weight: 600; padding: 0.4rem 0.85rem; border-radius: 999px; cursor: pointer; transition: all 0.15s; }
.register-status:hover { background: rgba(255,255,255,0.03); }
.register-status-dot { width: 8px; height: 8px; border-radius: 50%; }
.register-status-dot.online { background: var(--emerald); box-shadow: 0 0 8px rgba(16, 185, 129, 0.4); }
.register-status-dot.offline { background: var(--text-muted); }
.register-controls { display: flex; gap: 1.5rem; margin-bottom: 1.5rem; align-items: flex-start; flex-wrap: wrap; }
.register-info { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 1rem 1.25rem; display: flex; flex-direction: column; gap: 0.4rem; flex: 1; min-width: 240px; }
.register-info-row { display: flex; justify-content: space-between; font-size: 0.85rem; color: var(--text-secondary); }
.register-info-value { font-weight: 600; color: var(--text-primary); }
.register-actions { display: flex; gap: 0.5rem; }
.cash-count-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 0.75rem; }
.cash-result { margin-top: 1rem; padding: 1rem; background: rgba(0, 0, 0, 0.15); border-radius: var(--radius-md); display: flex; flex-direction: column; gap: 0.5rem; }
.cash-result-row { display: flex; justify-content: space-between; font-size: 0.9rem; color: var(--text-secondary); }
.cash-result-amount { font-weight: 700; color: var(--text-primary); }
.cash-diff { padding-top: 0.5rem; border-top: 1px solid var(--border-color); font-weight: 700; }
.cash-diff.positive .cash-result-amount { color: var(--emerald); }
.cash-diff.negative .cash-result-amount { color: var(--coral); }
@media (max-width: 600px) { .register-controls { flex-direction: column; } .cash-count-grid { grid-template-columns: repeat(2, 1fr); } }
</style>
