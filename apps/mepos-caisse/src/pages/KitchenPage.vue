<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { getStoredToken } from '@mepos/auth'
import { posApi } from '../services/api'

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'

const orders = ref([])
const error = ref(null)
const activeFilter = ref('all')
const soundEnabled = ref(true)
const liveStatus = ref('connected')
const flashingIds = ref(new Set())
const processingId = ref(null)
const bulkProcessing = ref(false)
const filterOptions = [
  { id: 'all', label: 'Toutes' },
  { id: 'open', label: 'En attente' },
  { id: 'preparing', label: 'En préparation' },
  { id: 'ready', label: 'Prêtes' },
  { id: 'served', label: 'Servies' },
]

let eventSource = null
let pollInterval = null
let reconnectTimeout = null
let audioCtx = null
let isUnmounted = false

onMounted(async () => {
  await fetchOrders()
  connectSse()
})

onUnmounted(() => {
  isUnmounted = true
  disconnectSse()
  if (audioCtx) {
    audioCtx.close().catch(() => {})
    audioCtx = null
  }
})

function getSseUrl() {
  const token = getStoredToken()
  const base = API_BASE.startsWith('http') ? API_BASE : window.location.origin + API_BASE
  return `${base}/pos/orders/stream?token=${encodeURIComponent(token || '')}`
}

function connectSse() {
  disconnectSse()

  try {
    const url = getSseUrl()
    eventSource = new EventSource(url)

    eventSource.onopen = () => {
      liveStatus.value = 'connected'
    }

    eventSource.addEventListener('pos_order_created', async () => {
      const beforeIds = new Set(orders.value.map(o => o.id))
      await fetchOrders()
      playNewOrderSound()
      // Detect new orders added during this fetch and flash them
      const afterIds = new Set(orders.value.map(o => o.id))
      const newIds = [...afterIds].filter(id => !beforeIds.has(id))
      if (newIds.length > 0) {
        const next = new Set(flashingIds.value)
        newIds.forEach(id => next.add(id))
        flashingIds.value = next
        // Clear flash after animation completes
        setTimeout(() => {
          if (isUnmounted) return
          const cleared = new Set(flashingIds.value)
          newIds.forEach(id => cleared.delete(id))
          flashingIds.value = cleared
        }, 1400)
      }
    })

    eventSource.addEventListener('pos_order_status_changed', () => {
      fetchOrders()
    })

    eventSource.onerror = () => {
      liveStatus.value = 'disconnected'
      disconnectSse()
      // Reconnect after 5 seconds
      reconnectTimeout = setTimeout(() => {
        connectSse()
      }, 5000)
    }
  } catch (err) {
    console.error('[Kitchen SSE] Connection error:', err)
    liveStatus.value = 'disconnected'
  }

  // Polling fallback: refresh every 30s in case SSE drops
  pollInterval = setInterval(() => {
    fetchOrders()
  }, 30000)
}

function disconnectSse() {
  if (eventSource) {
    eventSource.close()
    eventSource = null
  }
  if (pollInterval) {
    clearInterval(pollInterval)
    pollInterval = null
  }
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout)
    reconnectTimeout = null
  }
}

// ── Sound Alert System ──
// Generates a short two-tone chime using the Web Audio API.
// No audio files needed — works in all modern browsers.
function getAudioContext() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    } catch {
      return null
    }
  }
  // Resume if suspended (browsers require user interaction first)
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function playNewOrderSound() {
  if (!soundEnabled.value) return

  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime

  // Two-tone ascending chime (C5 → E5)
  const frequencies = [523.25, 659.25]
  const noteDuration = 0.12
  const gap = 0.08

  frequencies.forEach((freq, i) => {
    const start = now + i * (noteDuration + gap)

    // Oscillator
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, start)

    // Gain envelope (attack → sustain → release)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.3, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.001, start + noteDuration)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(start)
    osc.stop(start + noteDuration)
  })
}

async function fetchOrders() {
  try {
    const status = activeFilter.value === 'all' ? undefined : activeFilter.value
    const res = await posApi.getOrders(status)
    if (res.status === 'success') orders.value = res.data
    error.value = null
  } catch (err) {
    console.error('KitchenPage fetch error:', err)
    error.value = 'Impossible de charger les commandes. Vérifiez votre connexion.'
  }
}

async function markAsPreparing(id) {
  if (processingId.value) return
  processingId.value = id
  try {
    await posApi.updateOrderStatus(id, 'preparing')
    await fetchOrders()
  } finally {
    processingId.value = null
  }
}

async function markAsDone(id) {
  if (processingId.value) return
  processingId.value = id
  try {
    await posApi.updateOrderStatus(id, 'ready')
    await fetchOrders()
  } finally {
    processingId.value = null
  }
}

async function markAsServed(id) {
  if (processingId.value) return
  processingId.value = id
  try {
    await posApi.updateOrderStatus(id, 'served')
    await fetchOrders()
  } finally {
    processingId.value = null
  }
}

async function markAllAsReady() {
  if (bulkProcessing.value) return
  const preparingOrders = orders.value.filter(o => o.status === 'preparing')
  if (preparingOrders.length === 0) return
  if (!confirm(`Marquer les ${preparingOrders.length} commandes comme prêtes ?`)) return
  bulkProcessing.value = true
  try {
    await Promise.all(preparingOrders.map(o =>
      posApi.updateOrderStatus(o.id, 'ready')
    ))
    await fetchOrders()
  } catch (err) {
    console.error('[Kitchen] Bulk mark as ready error:', err)
  } finally {
    bulkProcessing.value = false
  }
}

async function cancelOrder(id) {
  if (processingId.value) return
  if (!confirm('Annuler cette commande ?')) return
  processingId.value = id
  try {
    await posApi.updateOrderStatus(id, 'cancelled')
    await fetchOrders()
  } finally {
    processingId.value = null
  }
}

function formatPrice(price) {
  return Number(price).toFixed(3).replace('.', ',') + ' TND'
}
</script>

<template>
  <div>
    <div class="view-title-section">
      <h1 class="view-title">Cuisine</h1>
      <span :class="['connection-dot', { connected: liveStatus === 'connected', disconnected: liveStatus === 'disconnected' }]"
        :title="liveStatus === 'connected' ? 'Connecté' : 'Déconnecté'"></span>
      <div class="kitchen-badge">{{ orders.length }} commandes</div>
      <button
        :class="['sound-toggle', { 'sound-muted': !soundEnabled }]"
        @click="soundEnabled = !soundEnabled"
        :title="soundEnabled ? 'Désactiver le son' : 'Activer le son'"
      >
        {{ soundEnabled ? '🔔' : '🔕' }}
      </button>
    </div>
    <div v-if="error" class="alert-banner alert-banner-danger" style="margin-bottom: 1rem;">
      {{ error }}
    </div>
    <div class="kitchen-stats">
      <div class="kitchen-stat"><span class="kitchen-stat-value">{{ orders.filter(o => o.status === 'open').length }}</span><span class="kitchen-stat-label">En attente</span></div>
      <div class="kitchen-stat kitchen-stat-preparing"><span class="kitchen-stat-value">{{ orders.filter(o => o.status === 'preparing').length }}</span><span class="kitchen-stat-label">En préparation</span></div>
      <div class="kitchen-stat kitchen-stat-done"><span class="kitchen-stat-value">{{ orders.filter(o => o.status === 'ready').length }}</span><span class="kitchen-stat-label">Prêtes</span></div>
      <div class="kitchen-stat kitchen-stat-served"><span class="kitchen-stat-value">{{ orders.filter(o => o.status === 'served').length }}</span><span class="kitchen-stat-label">Servies</span></div>
    </div>
    <div class="dept-filter-section">
      <button v-for="opt in filterOptions" :key="opt.id"
        :class="['dept-pill', { active: activeFilter === opt.id }]"
        @click="activeFilter = opt.id; fetchOrders()">{{ opt.label }}</button>
      <button v-if="activeFilter === 'preparing' && orders.length > 0" class="bulk-ready-btn"
        :disabled="bulkProcessing" @click="markAllAsReady">
        <span v-if="bulkProcessing" class="spinner" style="display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%;" />
        <span v-else>Tout marquer Prêt ({{ orders.length }})</span>
      </button>
    </div>
    <div class="kitchen-grid">
      <div v-for="order in orders" :key="order.id" :class="['kitchen-card', `kitchen-${order.status}`, { 'kitchen-flash': flashingIds.has(order.id) }]">
        <div class="kitchen-card-header">
          <div class="kitchen-card-info">
            <span class="kitchen-table">Table {{ order.table_id || '-' }}</span>
            <span class="kitchen-time">🕐 {{ new Date(order.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) }}</span>
          </div>
        </div>
        <div class="kitchen-card-items">
          <div v-for="(item, idx) in order.items" :key="idx" class="kitchen-item">
            <span class="kitchen-item-qty">{{ item.quantity }}×</span>
            <span class="kitchen-item-name">{{ item.item_name }}</span>
            <span v-if="item.notes" class="kitchen-item-notes">{{ item.notes }}</span>
          </div>
        </div>
        <div class="kitchen-card-actions">
          <button v-if="order.status === 'open'" class="touch-btn touch-btn-sm" style="flex: 1;"
            :disabled="processingId === order.id" @click="markAsPreparing(order.id)">
            <span v-if="processingId === order.id" class="spinner" style="display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%;" />
            <span v-else>Commencer</span>
          </button>
          <button v-if="order.status === 'preparing'" class="touch-btn touch-btn-sm" style="flex: 1;"
            :disabled="processingId === order.id" @click="markAsDone(order.id)">
            <span v-if="processingId === order.id" class="spinner" style="display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%;" />
            <span v-else>Prêt ✅</span>
          </button>
          <button v-if="order.status === 'ready'" class="touch-btn touch-btn-sm touch-btn-danger" style="flex: 1;"
            :disabled="processingId === order.id" @click="markAsServed(order.id)">
            <span v-if="processingId === order.id" class="spinner" style="display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(239,68,68,0.3); border-top-color: var(--coral); border-radius: 50%;" />
            <span v-else>Servi ✓</span>
          </button>
          <button v-if="order.status === 'open'" class="touch-btn touch-btn-sm touch-btn-outline kitchen-cancel-btn"
            :disabled="processingId === order.id" @click="cancelOrder(order.id)">
            <span v-if="processingId === order.id" class="spinner" style="display: inline-block; width: 12px; height: 12px; border: 2px solid rgba(239,68,68,0.2); border-top-color: var(--coral); border-radius: 50%;" />
            <span v-else>Annuler</span>
          </button>
        </div>
      </div>
      <div v-if="orders.length === 0" class="empty-state" style="grid-column: 1 / -1;">
        <div class="empty-state-icon">✅</div>
        <div class="empty-state-title">Toutes les commandes sont prêtes</div>
        <div class="empty-state-desc">Plus aucune commande en attente dans cette catégorie.</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kitchen-badge { font-size: 0.8rem; font-weight: 700; padding: 0.35rem 0.85rem; background: rgba(99, 102, 241, 0.1); color: var(--indigo-light); border-radius: 999px; border: 1px solid rgba(99, 102, 241, 0.2); }
.kitchen-stats { display: flex; gap: 0.75rem; margin-bottom: 1.5rem; }
.kitchen-stat { flex: 1; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 1rem; display: flex; flex-direction: column; gap: 0.25rem; text-align: center; }
.kitchen-stat-value { font-size: 1.5rem; font-weight: 800; color: var(--text-primary); }
.kitchen-stat-label { font-size: 0.7rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; }
.kitchen-stat-preparing .kitchen-stat-value { color: var(--amber); }
.kitchen-stat-done .kitchen-stat-value { color: var(--emerald); }
.kitchen-stat-served .kitchen-stat-value { color: var(--indigo-light); }
.kitchen-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1rem; }
.kitchen-card { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 1.25rem; display: flex; flex-direction: column; gap: 0.75rem; transition: all 0.2s ease; border-left: 3px solid var(--border-color); }
.kitchen-card:hover { box-shadow: var(--shadow-elevated); }
.kitchen-pending { border-left-color: var(--coral); }
.kitchen-preparing { border-left-color: var(--amber); background: rgba(245, 158, 11, 0.03); }
.kitchen-card-header { display: flex; justify-content: space-between; align-items: center; }
.kitchen-card-info { display: flex; align-items: center; gap: 0.75rem; }
.kitchen-table { font-size: 1.1rem; font-weight: 700; color: var(--text-primary); }
.kitchen-time { font-size: 0.75rem; color: var(--text-muted); font-weight: 500; }
.kitchen-card-items { display: flex; flex-direction: column; gap: 0.4rem; padding: 0.75rem; background: rgba(0, 0, 0, 0.15); border-radius: var(--radius-sm); }
.kitchen-item { display: flex; align-items: flex-start; gap: 0.4rem; flex-wrap: wrap; }
.kitchen-item-qty { font-size: 0.85rem; font-weight: 700; color: var(--indigo-light); min-width: 24px; }
.kitchen-item-name { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); }
.kitchen-item-notes { font-size: 0.75rem; color: var(--amber); font-weight: 500; padding: 0.1rem 0.35rem; background: rgba(245, 158, 11, 0.08); border-radius: 3px; }
.kitchen-card-actions { display: flex; gap: 0.5rem; margin-top: auto; }
.kitchen-cancel-btn { background: transparent; border: 1px solid rgba(239, 68, 68, 0.2); color: var(--coral); font-size: 0.72rem; padding: 0.3rem 0.6rem; flex: 0.5; }
.kitchen-cancel-btn:hover { background: rgba(239, 68, 68, 0.08); border-color: var(--coral); }
.sound-toggle { background: none; border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 0.3rem 0.6rem; cursor: pointer; font-size: 1rem; line-height: 1; transition: all 0.15s ease; display: flex; align-items: center; }
.sound-toggle:hover { background: var(--bg-elevated); border-color: var(--text-muted); }
.connection-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex-shrink: 0; transition: background 0.3s ease; }
.connection-dot.connected { background: var(--emerald); box-shadow: 0 0 6px rgba(16, 185, 129, 0.5); }
.connection-dot.disconnected { background: var(--coral); box-shadow: 0 0 6px rgba(239, 68, 68, 0.5); animation: pulse-dot 1.5s infinite; }
@keyframes pulse-dot { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
.bulk-ready-btn { background: var(--emerald); color: white; border: none; border-radius: var(--radius-md); padding: 0.35rem 0.85rem; cursor: pointer; font-size: 0.78rem; font-weight: 600; transition: all 0.15s ease; white-space: nowrap; display: flex; align-items: center; gap: 0.35rem; }
.bulk-ready-btn:hover { background: #059669; }
.bulk-ready-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.sound-muted { opacity: 0.4; filter: grayscale(1); }
.sound-muted:hover { opacity: 0.7; }
.kitchen-flash { animation: kitchenFlash 1.2s ease-out; }
@keyframes kitchenFlash {
  0% { background: rgba(99, 102, 241, 0.25); border-color: rgba(99, 102, 241, 0.5); box-shadow: 0 0 20px rgba(99, 102, 241, 0.3); }
  50% { background: rgba(99, 102, 241, 0.08); border-color: rgba(99, 102, 241, 0.25); box-shadow: 0 0 10px rgba(99, 102, 241, 0.1); }
  100% { background: transparent; border-color: var(--border-color); box-shadow: none; }
}
@media (max-width: 600px) { .kitchen-grid { grid-template-columns: 1fr; } }
</style>
