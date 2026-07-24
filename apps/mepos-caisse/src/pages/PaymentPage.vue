<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { posApi } from '../services/api'
import { MepsFormGroup as FormGroup, MepsInput as Input, MepsSelect as Select } from '@mepos/ui'

const route = useRoute()
const router = useRouter()
const orders = ref([])
const selectedOrder = ref(null)
const paymentMethod = ref('cash')
const splitCount = ref(2)
const amountGiven = ref(0)
const showReceipt = ref(false)
const error = ref(null)
const processing = ref(false)

onMounted(async () => {
  await fetchPendingOrders()
  // Auto-select order if coming from order flow
  const orderId = route.query.order
  if (orderId) {
    const order = orders.value.find(o => o.id === parseInt(orderId))
    if (order) selectOrder(order)
  }
})

async function fetchPendingOrders() {
  try {
    const res = await posApi.getPendingOrders()
    if (res.status === 'success') orders.value = res.data
    error.value = null
  } catch (err) {
    console.error('PaymentPage fetch error:', err)
    error.value = 'Impossible de charger les commandes. Vérifiez votre connexion.'
  }
}

const change = computed(() => {
  if (!selectedOrder.value || paymentMethod.value !== 'cash') return 0
  return Math.max(0, amountGiven.value - selectedOrder.value.total)
})

const splitAmount = computed(() => {
  if (!selectedOrder.value) return 0
  return selectedOrder.value.total / splitCount.value
})

const orderItems = computed(() => {
  if (!selectedOrder.value) return []
  return selectedOrder.value.items || []
})

function selectOrder(order) {
  selectedOrder.value = order
  amountGiven.value = 0
  showReceipt.value = false
}

async function processPayment() {
  if (!selectedOrder.value || processing.value) return
  processing.value = true
  error.value = null

  const method = paymentMethod.value === 'split' ? 'cash' : paymentMethod.value
  const amount = paymentMethod.value === 'split'
    ? splitAmount.value
    : selectedOrder.value.total

  try {
    await posApi.processPayment({
      order_id: selectedOrder.value.id,
      method,
      amount,
    })
    // (processPayment already marks order as 'paid' internally)
    // Release the table for dine-in orders
    const tableId = selectedOrder.value.table_id
    if (tableId) {
      try {
        await posApi.updateTableStatus(tableId, 'free')
      } catch (e) {
        console.warn('[Payment] Failed to release table:', e)
        // Non-critical — table can be released manually
      }
    }
    showReceipt.value = true
  } catch (err) {
    error.value = err.message || 'Erreur lors du paiement.'
  } finally {
    processing.value = false
  }
}

function closeReceipt() {
  showReceipt.value = false
  selectedOrder.value = null
  fetchPendingOrders()
}

function formatPrice(price) {
  return Number(price).toFixed(3).replace('.', ',') + ' TND'
}
</script>

<template>
  <div>
    <div class="view-title-section"><h1 class="view-title">Paiements</h1></div>
    <div v-if="error" class="alert-banner alert-banner-danger" style="margin-bottom: 1rem;">
      {{ error }}
    </div>
    <div class="payment-layout">
      <div class="payment-orders">
        <h3 class="payment-section-title">Commandes en attente</h3>
        <div class="payment-orders-list">
          <div v-for="order in orders" :key="order.id"
            :class="['payment-order-card', { selected: selectedOrder?.id === order.id }]"
            @click="selectOrder(order)">
            <div class="payment-order-header">
              <span class="payment-order-table">Table {{ order.table_id || '-' }}</span>
              <span class="payment-order-amount">{{ formatPrice(order.total) }}</span>
            </div>
            <div class="payment-order-meta">
              <span>{{ order.items?.length || 0 }} articles</span>
              <span>🕐 {{ new Date(order.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) }}</span>
            </div>
          </div>
          <div v-if="orders.length === 0" class="empty-state">
            <div class="empty-state-icon">✅</div>
            <div class="empty-state-title">Toutes les commandes sont payées</div>
            <div class="empty-state-desc">Aucune commande en attente de paiement.</div>
          </div>
        </div>
      </div>
      <div class="payment-terminal">
        <div v-if="!selectedOrder" class="empty-state" style="padding: 3rem 1rem;">
          <div class="empty-state-icon">💳</div>
          <div class="empty-state-title">Sélectionnez une commande</div>
          <div class="empty-state-desc">Choisissez une commande à encaisser depuis la liste.</div>
        </div>
        <template v-else-if="!showReceipt">
          <div class="terminal-header">
            <h3>{{ selectedOrder.order_type === 'takeaway' ? 'À emporter' : selectedOrder.order_type === 'delivery' ? 'Livraison' : `Table ${selectedOrder.table_id || '-'}` }}</h3>
            <span class="terminal-total">{{ formatPrice(selectedOrder.total) }}</span>
          </div>
          <div class="order-items-summary">
            <div v-for="(item, idx) in orderItems" :key="idx" class="order-item-row">
              <span class="order-item-qty">{{ item.quantity }}×</span>
              <span class="order-item-name">{{ item.item_name }}</span>
              <span class="order-item-price">{{ formatPrice(item.unit_price * item.quantity) }}</span>
            </div>
          </div>
          <div class="payment-methods">
            <button :class="['payment-method', { active: paymentMethod === 'cash' }]" @click="paymentMethod = 'cash'"><span class="payment-method-icon">💵</span><span>Espèces</span></button>
            <button :class="['payment-method', { active: paymentMethod === 'card' }]" @click="paymentMethod = 'card'"><span class="payment-method-icon">💳</span><span>Carte</span></button>
            <button :class="['payment-method', { active: paymentMethod === 'mobile' }]" @click="paymentMethod = 'mobile'"><span class="payment-method-icon">📱</span><span>Mobile</span></button>
            <button :class="['payment-method', { active: paymentMethod === 'split' }]" @click="paymentMethod = 'split'"><span class="payment-method-icon">✂️</span><span>Partager</span></button>
          </div>
          <div v-if="paymentMethod === 'cash'" class="cash-input-section">
            <FormGroup label="Montant reçu">
              <div class="cash-input-row">
                <Input v-model.number="amountGiven" type="number" step="0.001" placeholder="0,000" />
                <span class="cash-currency">TND</span>
              </div>
            </FormGroup>
            <div v-if="change > 0" class="cash-change">Monnaie à rendre : <strong>{{ formatPrice(change) }}</strong></div>
          </div>
          <div v-if="paymentMethod === 'split'" class="split-section">
            <p class="split-desc">Partagez le montant entre {{ splitCount }} personnes.</p>
            <FormGroup label="Nombre de parts">
              <Select v-model="splitCount" :options="[2,3,4,5,6,7,8].map(n => ({ value: n, label: String(n) }))" />
            </FormGroup>
            <div class="cash-change" style="text-align: center; font-size: 1.1rem;">
              {{ formatPrice(splitAmount) }} par personne
            </div>
          </div>
          <button class="touch-btn" style="width: 100%; margin-top: auto;" @click="processPayment">
            {{ paymentMethod === 'cash' ? 'Encaisser' : paymentMethod === 'card' ? 'Paiement par carte' : paymentMethod === 'split' ? 'Partager la note' : 'Paiement mobile' }}
          </button>
        </template>
        <div v-else class="receipt">
          <div class="receipt-header">
            <span class="receipt-icon">🧾</span>
            <span class="receipt-title">Paiement accepté</span>
          </div>
          <div class="receipt-content">
            <div class="receipt-row"><span>Table</span><span>{{ selectedOrder.table_id || '-' }}</span></div>
            <div class="receipt-row"><span>Méthode</span><span>{{ { cash: 'Espèces', card: 'Carte', mobile: 'Mobile', split: 'Partagé' }[paymentMethod] }}</span></div>
            <div class="receipt-row receipt-divider"></div>
            <div class="receipt-row receipt-total"><span>Total payé</span><span>{{ formatPrice(selectedOrder.total) }}</span></div>
            <div v-if="change > 0" class="receipt-row"><span>Monnaie rendue</span><span>{{ formatPrice(change) }}</span></div>
          </div>
          <div style="display: flex; gap: 0.5rem;">
            <button class="touch-btn touch-btn-secondary" style="flex: 1;" @click="closeReceipt">Nouveau paiement</button>
            <button class="touch-btn" style="flex: 1;" @click="router.push('/print?order=' + selectedOrder.id)">🖨️ Imprimer</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.payment-layout { display: grid; grid-template-columns: 1fr 400px; gap: 1.5rem; height: calc(100vh - 120px); }
.payment-section-title { font-size: 0.8rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 1rem; }
.payment-orders { display: flex; flex-direction: column; }
.payment-orders-list { display: flex; flex-direction: column; gap: 0.5rem; overflow-y: auto; flex: 1; }
.payment-order-card { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 1rem; cursor: pointer; transition: all 0.15s ease; }
.payment-order-card:hover { border-color: var(--border-hover); }
.payment-order-card.selected { border-color: var(--indigo); background: rgba(99, 102, 241, 0.04); }
.payment-order-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem; }
.payment-order-table { font-size: 1rem; font-weight: 700; color: var(--text-primary); }
.payment-order-amount { font-size: 1.1rem; font-weight: 800; color: var(--indigo-light); }
.payment-order-meta { display: flex; gap: 1rem; font-size: 0.78rem; color: var(--text-secondary); }
.payment-terminal { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 1.5rem; display: flex; flex-direction: column; gap: 1.5rem; }
.terminal-header { display: flex; justify-content: space-between; align-items: center; }
.terminal-header h3 { font-size: 1.1rem; font-weight: 700; margin: 0; color: var(--text-primary); }
.terminal-total { font-size: 1.5rem; font-weight: 800; color: var(--indigo-light); }
.payment-methods { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
.payment-method { background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 1rem; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 0.35rem; transition: all 0.15s; color: var(--text-secondary); font-size: 0.8rem; font-weight: 600; }
.payment-method:hover { background: rgba(255,255,255,0.04); border-color: var(--border-hover); }
.payment-method.active { border-color: var(--indigo); background: rgba(99, 102, 241, 0.08); color: var(--indigo-light); }
.payment-method-icon { font-size: 1.5rem; }
.cash-input-section { display: flex; flex-direction: column; gap: 0.5rem; }
.cash-input-row { display: flex; gap: 0.5rem; align-items: center; }
.cash-input-row .form-input { flex: 1; }
.cash-currency { font-size: 1rem; font-weight: 700; color: var(--text-secondary); }
.cash-change { padding: 0.75rem; background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.15); border-radius: var(--radius-sm); color: var(--emerald); font-size: 0.9rem; }
.split-desc { font-size: 0.85rem; color: var(--text-secondary); }
.receipt { display: flex; flex-direction: column; gap: 1.25rem; }
.receipt-header { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding-bottom: 1rem; border-bottom: 2px dashed var(--border-color); }
.receipt-icon { font-size: 2rem; }
.receipt-title { font-size: 1.1rem; font-weight: 700; color: var(--emerald); }
.receipt-content { display: flex; flex-direction: column; gap: 0.5rem; }
.receipt-row { display: flex; justify-content: space-between; font-size: 0.9rem; color: var(--text-secondary); }
.receipt-total { font-size: 1.1rem; font-weight: 700; color: var(--text-primary); }
.receipt-divider { border-top: 1px solid var(--border-color); padding-top: 0.5rem; }
@media (max-width: 900px) { .payment-layout { grid-template-columns: 1fr; height: auto; } }
</style>
