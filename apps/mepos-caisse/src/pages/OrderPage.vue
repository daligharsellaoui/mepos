<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { posApi } from '../services/api'
import { MepsInput as Input, MepsSelect as Select, MepsBadge } from '@mepos/ui'

const router = useRouter()

const categories = ref([])
const menuItems = ref([])
const tables = ref([])
const customers = ref([])
const activeCategory = ref('')
const cart = ref([])
const searchQuery = ref('')
const loading = ref(true)
const error = ref(null)
const submitting = ref(false)
const orderCreated = ref(null)

// Order configuration
const selectedTable = ref(null)
const orderType = ref('dine-in')
const guestCount = ref(1)
const customerSearch = ref('')
const selectedCustomer = ref(null)

const orderTypes = [
  { value: 'dine-in', label: 'Sur place' },
  { value: 'takeaway', label: 'À emporter' },
  { value: 'delivery', label: 'Livraison' },
]

const filteredItems = computed(() => {
  let items = menuItems.value.filter(i => i.category_id === activeCategory.value)
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    items = items.filter(i => i.name.toLowerCase().includes(q))
  }
  return items
})

const freeTables = computed(() => tables.value.filter(t => t.status === 'free'))
const occupiedTables = computed(() => tables.value.filter(t => t.status === 'occupied'))

const filteredCustomers = computed(() => {
  if (!customerSearch.value) return []
  const q = customerSearch.value.toLowerCase()
  return customers.value.filter(c =>
    c.name?.toLowerCase().includes(q) ||
    c.phone?.toLowerCase().includes(q) ||
    c.email?.toLowerCase().includes(q)
  ).slice(0, 5)
})

const cartTotal = computed(() => cart.value.reduce((sum, item) => sum + item.price * item.qty, 0))
const cartCount = computed(() => cart.value.reduce((sum, item) => sum + item.qty, 0))

onMounted(async () => {
  try {
    const [catRes, itemRes, tableRes, custRes] = await Promise.all([
      posApi.getCategories(),
      posApi.getMenuItems(),
      posApi.getTables(),
      posApi.getCustomers(),
    ])
    if (catRes.status === 'success') {
      categories.value = catRes.data
      if (catRes.data.length > 0) activeCategory.value = catRes.data[0].id
    }
    if (itemRes.status === 'success') menuItems.value = itemRes.data
    if (tableRes.status === 'success') tables.value = tableRes.data
    if (custRes.status === 'success') customers.value = custRes.data
    error.value = null
  } catch (err) {
    console.error('OrderPage fetch error:', err)
    error.value = 'Impossible de charger les données. Vérifiez votre connexion.'
  } finally {
    loading.value = false
  }
})

function addToCart(item) {
  const existing = cart.value.find(i => i.id === item.id)
  if (existing) { existing.qty++ }
  else { cart.value.push({ ...item, qty: 1 }) }
}

function removeFromCart(id) {
  const idx = cart.value.findIndex(i => i.id === id)
  if (idx > -1) {
    if (cart.value[idx].qty > 1) { cart.value[idx].qty-- }
    else { cart.value.splice(idx, 1) }
  }
}

function clearCart() {
  cart.value = []
  orderCreated.value = null
}

function selectCustomer(c) {
  selectedCustomer.value = c
  customerSearch.value = ''
}

function clearCustomer() {
  selectedCustomer.value = null
}

async function submitOrder() {
  if (cart.value.length === 0 || submitting.value) return
  submitting.value = true
  error.value = null

  const items = cart.value.map(i => ({
    menu_item_id: i.id,
    item_name: i.name,
    quantity: i.qty,
    unit_price: i.price,
  }))

  try {
    // Step 1: Create the order header
    const res = await posApi.createOrder({
      order_type: orderType.value,
      guest_count: guestCount.value,
      table_id: selectedTable.value || null,
      customer_id: selectedCustomer.value?.id || null,
    })

    if (res.status === 'success') {
      const orderId = res.data.id

      // Step 2: Add all items in parallel
      await Promise.all(items.map(item =>
        posApi.addOrderItem(orderId, item)
      ))

      // Fetch the complete order with items
      const fullOrder = await posApi.getOrder(orderId)
      orderCreated.value = fullOrder.status === 'success' ? fullOrder.data : { id: orderId, items }

      // Mark table as occupied if dine-in with table selected
      if (selectedTable.value && orderType.value === 'dine-in') {
        try {
          await posApi.updateTableStatus(selectedTable.value, 'occupied')
        } catch {
          // Non-critical: table status can be updated manually
          console.warn('Failed to update table status')
        }
      }

      cart.value = []
    } else {
      error.value = res.message || 'Erreur lors de la création de la commande.'
    }
  } catch (err) {
    error.value = err.message || 'Erreur réseau lors de la création de la commande.'
  } finally {
    submitting.value = false
  }
}

function goToPayment(orderId) {
  router.push(`/payments?order=${orderId}`)
}

function formatPrice(price) {
  return Number(price).toFixed(3).replace('.', ',') + ' TND'
}
</script>

<template>
  <div class="order-layout">
    <div class="order-menu">
      <div class="order-toolbar">
        <div class="table-search-bar">
          <Input v-model="searchQuery" type="text" placeholder="Rechercher un article..." />
        </div>
        <div class="dept-filter-section">
          <button v-for="cat in categories" :key="cat.id"
            :class="['dept-pill', { active: activeCategory === cat.id }]"
            @click="activeCategory = cat.id">
            <span style="margin-right: 0.35rem;">{{ cat.icon }}</span>
            {{ cat.name }}
          </button>
        </div>
      </div>

      <div v-if="error" class="alert-banner alert-banner-danger" style="margin-bottom: 0.75rem;">
        {{ error }}
      </div>

      <div v-if="orderCreated" class="order-success-banner">
        <div class="order-success-icon">✅</div>
        <div class="order-success-info">
          <strong>Commande #{{ orderCreated.id }} créée</strong>
          <span style="font-size: 0.8rem; color: var(--text-secondary);">
            {{ orderType === 'dine-in' ? (selectedTable ? `Table ${selectedTable}` : 'Sur place') : orderType === 'takeaway' ? 'À emporter' : 'Livraison' }}
            — {{ formatPrice(orderCreated.total || cartTotal) }}
          </span>
        </div>
        <button class="touch-btn touch-btn-sm" style="background: var(--emerald);" @click="goToPayment(orderCreated.id)">
          Aller au paiement →
        </button>
        <button class="touch-btn touch-btn-sm touch-btn-secondary" @click="orderCreated = null">
          Continuer
        </button>
      </div>

      <div v-if="loading" class="empty-state">
        <div class="spinner" style="width: 32px; height: 32px; border: 3px solid rgba(255,255,255,0.05); border-top-color: var(--indigo); border-radius: 50%;" />
      </div>
      <div v-if="!error" class="menu-grid">
        <button v-for="item in filteredItems" :key="item.id" class="menu-item-card" @click="addToCart(item)">
          <div class="menu-item-icon">{{ categories.find(c => c.id === item.category_id)?.icon || '🍽️' }}</div>
          <div class="menu-item-info">
            <span class="menu-item-name">{{ item.name }}</span>
            <span class="menu-item-price">{{ formatPrice(item.price) }}</span>
          </div>
          <div v-if="item.popular" class="menu-item-badge">Populaire</div>
        </button>
        <div v-if="filteredItems.length === 0" class="empty-state">
          <div class="empty-state-icon">🔍</div>
          <div class="empty-state-title">Aucun article</div>
          <div class="empty-state-desc">Essayez une autre catégorie ou modifiez votre recherche.</div>
        </div>
      </div>
    </div>

    <div class="order-cart">
      <div class="cart-header">
        <h3 class="cart-title">Commande</h3>
        <span class="cart-count" v-if="cartCount > 0">{{ cartCount }} article(s)</span>
        <span v-else class="cart-empty-label">Vide</span>
      </div>

      <!-- Order Config -->
      <div class="cart-config" v-if="cartCount > 0">
        <div class="cart-config-row">
          <label class="cart-config-label">Type</label>
          <Select v-model="orderType" :options="orderTypes" style="width: auto;" />
        </div>
        <div class="cart-config-row">
          <label class="cart-config-label">Table</label>
          <Select
            v-model="selectedTable"
            :options="[
              { value: null, label: '— Aucune —' },
              ...freeTables.map(t => ({ value: t.id, label: `Table ${t.number}` })),
            ]"
            :disabled="orderType !== 'dine-in'"
            style="width: auto;"
          />
        </div>
        <div class="cart-config-row">
          <label class="cart-config-label">Convives</label>
          <Input v-model.number="guestCount" type="number" min="1" max="20" style="width: 60px;" />
        </div>
        <div class="cart-config-row">
          <label class="cart-config-label">Client</label>
          <div class="customer-select-wrap">
            <Input
              v-if="!selectedCustomer"
              v-model="customerSearch"
              placeholder="Rechercher..."
              style="width: 100%;"
            />
            <div v-if="selectedCustomer" class="selected-customer">
              <span>{{ selectedCustomer.name }}</span>
              <button class="customer-clear" @click="clearCustomer">×</button>
            </div>
            <div v-if="customerSearch && filteredCustomers.length" class="customer-dropdown">
              <button v-for="c in filteredCustomers" :key="c.id" class="customer-option" @click="selectCustomer(c)">
                <strong>{{ c.name }}</strong>
                <span style="font-size: 0.7rem; color: var(--text-muted);">{{ c.phone || c.email || '' }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="cart-items">
        <div v-if="cart.length === 0" class="empty-state" style="padding: 2rem 1rem;">
          <div class="empty-state-icon">🛒</div>
          <div class="empty-state-title" style="font-size: 0.95rem;">Panier vide</div>
          <div class="empty-state-desc" style="font-size: 0.8rem;">Sélectionnez des articles depuis le menu.</div>
        </div>
        <div v-for="item in cart" :key="item.id" class="cart-item">
          <div class="cart-item-info">
            <div class="cart-item-name">{{ item.name }}</div>
            <div class="cart-item-subtotal">{{ formatPrice(item.price * item.qty) }}</div>
          </div>
          <div class="cart-item-actions">
            <button class="cart-qty-btn" @click="removeFromCart(item.id)">−</button>
            <span class="cart-qty">{{ item.qty }}</span>
            <button class="cart-qty-btn cart-qty-btn-add" @click="addToCart(item)">+</button>
          </div>
        </div>
      </div>

      <div class="cart-footer">
        <div class="cart-total-row">
          <span>Total</span>
          <span class="cart-total-amount">{{ formatPrice(cartTotal) }}</span>
        </div>
        <div class="cart-actions">
          <button class="touch-btn touch-btn-secondary" style="flex: 1;" :disabled="cart.length === 0" @click="clearCart">Vider</button>
          <button class="touch-btn" style="flex: 2;" :disabled="cart.length === 0 || submitting" @click="submitOrder">
            <span v-if="submitting" class="spinner" style="display: inline-block; width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%;" />
            <span v-else>Valider</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.order-layout { display: grid; grid-template-columns: 1fr 340px; gap: 1.5rem; height: 100%; min-height: 0; }
.order-menu { display: flex; flex-direction: column; gap: 1rem; overflow: hidden; }
.order-toolbar { display: flex; flex-direction: column; gap: 0.75rem; }

.order-success-banner {
  display: flex; align-items: center; gap: 0.75rem;
  padding: 0.75rem 1rem;
  background: rgba(16, 185, 129, 0.08);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: var(--radius-md);
  animation: slideUp 0.3s ease;
}
.order-success-icon { font-size: 1.5rem; }
.order-success-info { display: flex; flex-direction: column; gap: 0.1rem; flex: 1; }

.cart-config {
  padding: 0.75rem 1.25rem;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
.cart-config-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.cart-config-label {
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  white-space: nowrap;
}
.customer-select-wrap { position: relative; flex: 1; max-width: 180px; }
.selected-customer {
  display: flex; align-items: center; gap: 0.35rem;
  padding: 0.3rem 0.5rem;
  background: rgba(99, 102, 241, 0.08);
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--indigo-light);
}
.customer-clear {
  background: none; border: none; color: var(--text-muted);
  cursor: pointer; font-size: 1rem; padding: 0; line-height: 1;
}
.customer-dropdown {
  position: absolute; top: 100%; left: 0; right: 0; z-index: 100;
  background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); margin-top: 0.25rem;
  box-shadow: var(--shadow-elevated); overflow: hidden;
}
.customer-option {
  display: flex; flex-direction: column; gap: 0.1rem;
  width: 100%; padding: 0.5rem 0.75rem;
  background: none; border: none; text-align: left;
  color: var(--text-primary); font-size: 0.8rem;
  cursor: pointer; transition: background 0.1s;
}
.customer-option:hover { background: rgba(255,255,255,0.03); }

.menu-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 0.75rem; overflow-y: auto; flex: 1; padding-bottom: 0.5rem; }
.menu-item-card { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: 1rem; cursor: pointer; transition: all 0.15s ease; display: flex; flex-direction: column; align-items: center; gap: 0.5rem; text-align: center; position: relative; min-height: 120px; }
.menu-item-card:hover { border-color: var(--indigo); background: rgba(99, 102, 241, 0.04); transform: translateY(-2px); box-shadow: var(--shadow-glow); }
.menu-item-card:active { transform: scale(0.97); }
.menu-item-icon { font-size: 1.75rem; line-height: 1; }
.menu-item-info { display: flex; flex-direction: column; gap: 0.2rem; }
.menu-item-name { font-size: 0.825rem; font-weight: 600; color: var(--text-primary); line-height: 1.2; }
.menu-item-price { font-size: 0.85rem; font-weight: 700; color: var(--indigo-light); }
.menu-item-badge { position: absolute; top: 0.35rem; right: 0.35rem; font-size: 0.55rem; font-weight: 700; padding: 0.1rem 0.35rem; background: rgba(245, 158, 11, 0.1); color: var(--amber); border-radius: 3px; text-transform: uppercase; }

.order-cart { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); display: flex; flex-direction: column; overflow: hidden; }
.cart-header { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.25rem; border-bottom: 1px solid var(--border-color); }
.cart-title { font-size: 0.95rem; font-weight: 700; margin: 0; color: var(--text-primary); }
.cart-count { font-size: 0.75rem; font-weight: 600; color: var(--indigo-light); background: rgba(99, 102, 241, 0.08); padding: 0.2rem 0.6rem; border-radius: 999px; }
.cart-empty-label { font-size: 0.75rem; color: var(--text-muted); }
.cart-items { flex: 1; overflow-y: auto; padding: 0.5rem; }
.cart-item { display: flex; align-items: center; justify-content: space-between; padding: 0.65rem 0.75rem; border-radius: var(--radius-sm); transition: background 0.12s; }
.cart-item:hover { background: rgba(255, 255, 255, 0.02); }
.cart-item-info { display: flex; flex-direction: column; gap: 0.1rem; }
.cart-item-name { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); }
.cart-item-subtotal { font-size: 0.8rem; color: var(--indigo-light); font-weight: 600; }
.cart-item-actions { display: flex; align-items: center; gap: 0.4rem; }
.cart-qty-btn { width: 28px; height: 28px; border-radius: 50%; border: 1px solid var(--border-color); background: transparent; color: var(--text-secondary); font-size: 1rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.12s; }
.cart-qty-btn:hover { background: rgba(239, 68, 68, 0.1); color: var(--coral); border-color: rgba(239, 68, 68, 0.2); }
.cart-qty-btn-add:hover { background: rgba(16, 185, 129, 0.1); color: var(--emerald); border-color: rgba(16, 185, 129, 0.2); }
.cart-qty { font-size: 0.9rem; font-weight: 700; color: var(--text-primary); min-width: 20px; text-align: center; }
.cart-footer { padding: 1rem 1.25rem; border-top: 1px solid var(--border-color); display: flex; flex-direction: column; gap: 0.75rem; }
.cart-total-row { display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem; font-weight: 600; color: var(--text-secondary); }
.cart-total-amount { font-size: 1.25rem; font-weight: 800; color: var(--text-primary); }
.cart-actions { display: flex; gap: 0.5rem; }
@media (max-width: 900px) { .order-layout { grid-template-columns: 1fr; grid-template-rows: auto 1fr; } .order-cart { border-radius: var(--radius-lg) var(--radius-lg) 0 0; } .menu-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); } }
</style>
