<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { posApi } from '../services/api'

const route = useRoute()
const router = useRouter()

const order = ref(null)
const loading = ref(true)
const error = ref(null)
const printed = ref(false)

const typeLabels = { 'dine-in': 'Sur place', takeaway: 'À emporter', delivery: 'Livraison' }

onMounted(async () => {
  const orderId = route.query.order
  if (!orderId) {
    error.value = 'Aucune commande spécifiée.'
    loading.value = false
    return
  }

  try {
    const res = await posApi.getOrder(parseInt(orderId))
    if (res.status === 'success') {
      order.value = res.data
    } else {
      error.value = res.message || 'Commande non trouvée.'
    }
  } catch (err) {
    error.value = err.message || 'Erreur lors du chargement de la commande.'
  } finally {
    loading.value = false
  }
})

function handlePrint() {
  printed.value = true
  // Small delay to ensure receipt is fully rendered
  setTimeout(() => window.print(), 300)
}

function goBack() {
  router.push('/payments')
}

function formatPrice(price) {
  return Number(price).toFixed(3).replace('.', ',') + ' TND'
}

function formatDate(date) {
  const d = new Date(date)
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
  <div class="print-page">
    <!-- Actions bar (hidden when printing) -->
    <div class="print-actions no-print">
      <button class="touch-btn" :disabled="loading || !order" @click="handlePrint">
        🖨️ Imprimer le reçu
      </button>
      <button class="touch-btn touch-btn-secondary" @click="goBack">
        ← Retour
      </button>
      <span v-if="printed" class="print-hint">Appuyez sur Ctrl+P ou Cmd+P pour imprimer</span>
    </div>

    <div v-if="loading" class="print-loading">
      <div class="spinner" style="width: 32px; height: 32px; border: 3px solid rgba(255,255,255,0.05); border-top-color: var(--indigo); border-radius: 50%;" />
      <p>Chargement du reçu...</p>
    </div>

    <div v-else-if="error" class="print-error">
      <p>{{ error }}</p>
      <button class="touch-btn" @click="goBack">Retour</button>
    </div>

    <!-- Receipt content -->
    <div v-else-if="order" class="receipt-paper" id="receipt">
      <div class="receipt-store">
        <div class="receipt-logo">🧾</div>
        <h2 class="receipt-store-name">mePOS Restaurant</h2>
        <p class="receipt-store-info">Tunis, Tunisie</p>
        <p class="receipt-store-info">Tél: +216 XX XXX XXX</p>
      </div>

      <div class="receipt-divider">━━━━━━━━━━━━━━━━━━━━━━━━</div>

      <div class="receipt-meta">
        <div class="receipt-meta-row">
          <span class="receipt-meta-label">N° commande</span>
          <span class="receipt-meta-value">#{{ order.id }}</span>
        </div>
        <div class="receipt-meta-row">
          <span class="receipt-meta-label">Date</span>
          <span class="receipt-meta-value">{{ formatDate(order.created_at) }}</span>
        </div>
        <div class="receipt-meta-row">
          <span class="receipt-meta-label">Type</span>
          <span class="receipt-meta-value">{{ typeLabels[order.order_type] || order.order_type }}</span>
        </div>
        <div v-if="order.table_id" class="receipt-meta-row">
          <span class="receipt-meta-label">Table</span>
          <span class="receipt-meta-value">{{ order.table_id }}</span>
        </div>
        <div v-if="order.guest_count > 1" class="receipt-meta-row">
          <span class="receipt-meta-label">Convives</span>
          <span class="receipt-meta-value">{{ order.guest_count }}</span>
        </div>
      </div>

      <div class="receipt-divider">━━━━━━━━━━━━━━━━━━━━━━━━</div>

      <div class="receipt-items">
        <div class="receipt-items-header">
          <span class="receipt-col-qty">Qté</span>
          <span class="receipt-col-name">Article</span>
          <span class="receipt-col-price">Prix</span>
        </div>
        <div v-for="(item, idx) in order.items" :key="idx" class="receipt-item">
          <span class="receipt-col-qty">{{ item.quantity }}×</span>
          <span class="receipt-col-name">{{ item.item_name }}</span>
          <span class="receipt-col-price">{{ formatPrice(item.line_total || item.unit_price * item.quantity) }}</span>
        </div>
      </div>

      <div class="receipt-divider">━━━━━━━━━━━━━━━━━━━━━━━━</div>

      <div class="receipt-totals">
        <div class="receipt-total-row">
          <span>Sous-total</span>
          <span>{{ formatPrice(order.subtotal) }}</span>
        </div>
        <div class="receipt-total-row">
          <span>TVA (19%)</span>
          <span>{{ formatPrice(order.tax) }}</span>
        </div>
        <div class="receipt-total-row">
          <span>Service (10%)</span>
          <span>{{ formatPrice(order.service_charge) }}</span>
        </div>
        <div class="receipt-total-row receipt-total-final">
          <span>Total</span>
          <span>{{ formatPrice(order.total) }}</span>
        </div>
      </div>

      <div class="receipt-divider">━━━━━━━━━━━━━━━━━━━━━━━━</div>

      <div class="receipt-payment">
        <p class="receipt-paid-text">✅ Paiement accepté</p>
        <p class="receipt-thanks">Merci de votre visite !</p>
      </div>

      <div class="receipt-footer">
        <p>mePOS — Restaurant Management</p>
        <p class="receipt-footer-small">Reçu généré le {{ formatDate(new Date()) }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ── Print-specific global overrides ── */
@media print {
  .no-print { display: none !important; }
  .print-loading, .print-error { display: none !important; }
  body { background: white !important; }
  .print-page { padding: 0 !important; background: white !important; }
  .receipt-paper { box-shadow: none !important; border: none !important; padding: 0 !important; max-width: 100% !important; }
  .receipt-store-name { color: #000 !important; }
  .receipt-meta-value, .receipt-total-row span, .receipt-item span { color: #000 !important; }
}

.print-page {
  min-height: 100vh;
  background: var(--bg-app);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem 1rem;
}

.print-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 2rem;
  flex-wrap: wrap;
  justify-content: center;
}

.print-hint {
  font-size: 0.8rem;
  color: var(--text-muted);
  font-style: italic;
}

.print-loading, .print-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 4rem 2rem;
  color: var(--text-secondary);
}

/* ── Receipt Paper ── */
.receipt-paper {
  background: white;
  color: #222;
  max-width: 320px;
  width: 100%;
  padding: 1.5rem;
  border-radius: 4px;
  box-shadow: 0 4px 24px rgba(0,0,0,0.15);
  font-family: 'Courier New', 'Courier', monospace;
  font-size: 0.75rem;
  line-height: 1.5;
}

.receipt-store {
  text-align: center;
  margin-bottom: 0.5rem;
}

.receipt-logo {
  font-size: 2rem;
  margin-bottom: 0.25rem;
}

.receipt-store-name {
  font-size: 1rem;
  font-weight: 700;
  margin: 0 0 0.25rem;
  color: #111;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.receipt-store-info {
  font-size: 0.7rem;
  color: #555;
  margin: 0;
  line-height: 1.4;
}

.receipt-divider {
  text-align: center;
  color: #999;
  font-size: 0.7rem;
  letter-spacing: 0.15em;
  margin: 0.4rem 0;
}

/* ── Meta ── */
.receipt-meta {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.receipt-meta-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
}

.receipt-meta-label {
  color: #666;
}

.receipt-meta-value {
  font-weight: 600;
  color: #222;
}

/* ── Items ── */
.receipt-items-header {
  display: flex;
  font-weight: 700;
  font-size: 0.7rem;
  color: #444;
  border-bottom: 1px dashed #ccc;
  padding-bottom: 0.3rem;
  margin-bottom: 0.3rem;
}

.receipt-item {
  display: flex;
  align-items: center;
  padding: 0.15rem 0;
  font-size: 0.72rem;
}

.receipt-col-qty {
  width: 2rem;
  text-align: left;
  color: #555;
}

.receipt-col-name {
  flex: 1;
  text-align: left;
  color: #222;
}

.receipt-col-price {
  width: 4rem;
  text-align: right;
  font-weight: 600;
  color: #222;
}

/* ── Totals ── */
.receipt-totals {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.receipt-total-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  color: #444;
}

.receipt-total-final {
  font-size: 0.9rem;
  font-weight: 800;
  color: #111;
  border-top: 1px dashed #ccc;
  padding-top: 0.3rem;
  margin-top: 0.2rem;
}

/* ── Payment ── */
.receipt-payment {
  text-align: center;
  margin: 0.5rem 0;
}

.receipt-paid-text {
  font-size: 0.85rem;
  font-weight: 700;
  color: #16a34a;
  margin: 0 0 0.25rem;
}

.receipt-thanks {
  font-size: 0.75rem;
  color: #555;
  margin: 0;
}

/* ── Footer ── */
.receipt-footer {
  text-align: center;
  margin-top: 0.5rem;
  font-size: 0.65rem;
  color: #999;
}

.receipt-footer p {
  margin: 0;
  line-height: 1.4;
}

.receipt-footer-small {
  font-size: 0.6rem;
  color: #bbb;
}
</style>
