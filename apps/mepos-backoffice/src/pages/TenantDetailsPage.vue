<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../api'
import { renderIcon } from '@mepos/icons'

const route = useRoute()
const router = useRouter()
const tenant = ref(null)
const subscription = ref(null)
const loading = ref(true)
const activeTab = ref('overview')

async function fetchTenant() {
  try {
    const { data } = await api.getTenant(route.params.id)
    tenant.value = data.data
    subscription.value = data.data.subscription
  } catch (e) {
    console.error('Failed to load tenant', e)
  }
  loading.value = false
}

function getStatusColor(status) {
  switch (status) {
    case 'active': return 'var(--green)'
    case 'trial': return 'var(--amber)'
    case 'suspended': return 'var(--coral)'
    case 'cancelled': return 'var(--text-muted)'
    default: return 'var(--text-muted)'
  }
}

onMounted(fetchTenant)
</script>

<template>
  <div class="tenant-detail">
    <button class="back-btn" @click="router.push('/tenants')">
      <span v-html="renderIcon('chevronLeft', 16)" /> Back to Tenants
    </button>

    <div v-if="loading" class="loading-state">Loading...</div>
    <template v-else-if="tenant">
      <div class="detail-header">
        <div class="detail-header-info">
          <h1 class="detail-title">{{ tenant.restaurant_name }}</h1>
          <div class="detail-meta">
            <span class="status-badge" :style="{ background: getStatusColor(tenant.status) + '20', color: getStatusColor(tenant.status) }">{{ tenant.status }}</span>
            <span class="meta-item">{{ tenant.plan }} plan</span>
            <span class="meta-item">{{ tenant.subdomain }}.mepos.app</span>
          </div>
        </div>
      </div>

      <div class="tabs">
        <button v-for="tab in ['overview', 'subscription', 'settings']" :key="tab" :class="['tab', { active: activeTab === tab }]" @click="activeTab = tab">
          {{ tab.charAt(0).toUpperCase() + tab.slice(1) }}
        </button>
      </div>

      <div v-if="activeTab === 'overview'" class="tab-content">
        <div class="info-grid">
          <div class="info-card"><span class="info-label">Owner</span><span class="info-value">{{ tenant.owner_name || '-' }}</span></div>
          <div class="info-card"><span class="info-label">Custom Domain</span><span class="info-value">{{ tenant.custom_domain || '-' }}</span></div>
          <div class="info-card"><span class="info-label">Active Users</span><span class="info-value">{{ tenant.active_users }}</span></div>
          <div class="info-card"><span class="info-label">Branches</span><span class="info-value">{{ tenant.branches_count }}</span></div>
          <div class="info-card"><span class="info-label">Storage Used</span><span class="info-value">{{ (tenant.storage_used_mb / 1024).toFixed(2) }} GB</span></div>
          <div class="info-card"><span class="info-label">Agent Status</span><span class="info-value">{{ tenant.agent_status }}</span></div>
          <div class="info-card"><span class="info-label">POS Type</span><span class="info-value">{{ tenant.pos_type || '-' }}</span></div>
          <div class="info-card"><span class="info-label">Version</span><span class="info-value">{{ tenant.current_version || '-' }}</span></div>
          <div class="info-card"><span class="info-label">Created</span><span class="info-value">{{ new Date(tenant.created_at).toLocaleDateString() }}</span></div>
          <div class="info-card"><span class="info-label">Last Login</span><span class="info-value">{{ tenant.last_login_at ? new Date(tenant.last_login_at).toLocaleDateString() : '-' }}</span></div>
        </div>
      </div>

      <div v-if="activeTab === 'subscription'" class="tab-content">
        <div v-if="subscription" class="info-grid">
          <div class="info-card"><span class="info-label">Plan</span><span class="info-value">{{ subscription.plan_name }}</span></div>
          <div class="info-card"><span class="info-label">Status</span><span class="info-value">{{ subscription.status }}</span></div>
          <div class="info-card"><span class="info-label">Price</span><span class="info-value">{{ subscription.price }} {{ subscription.currency }}</span></div>
          <div class="info-card"><span class="info-label">Billing</span><span class="info-value">{{ subscription.billing_cycle }}</span></div>
          <div class="info-card"><span class="info-label">Start Date</span><span class="info-value">{{ new Date(subscription.start_date).toLocaleDateString() }}</span></div>
          <div class="info-card"><span class="info-label">End Date</span><span class="info-value">{{ subscription.end_date ? new Date(subscription.end_date).toLocaleDateString() : '-' }}</span></div>
          <div class="info-card"><span class="info-label">Auto Renew</span><span class="info-value">{{ subscription.auto_renew ? 'Yes' : 'No' }}</span></div>
          <div class="info-card"><span class="info-label">Payment Method</span><span class="info-value">{{ subscription.payment_method || '-' }}</span></div>
        </div>
        <div v-else class="empty-state">No subscription data</div>
      </div>

      <div v-if="activeTab === 'settings'" class="tab-content">
        <div class="empty-state">Settings management coming soon</div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.back-btn { display: inline-flex; align-items: center; gap: 0.35rem; background: transparent; border: 1px solid var(--border-color); color: var(--text-secondary); padding: 0.4rem 0.75rem; border-radius: var(--radius-md); font-size: 0.8rem; cursor: pointer; margin-bottom: 1rem; }
.back-btn:hover { border-color: var(--indigo); color: var(--indigo-light); }
.detail-header { margin-bottom: 1.5rem; }
.detail-title { font-size: 1.5rem; font-weight: 700; color: var(--text-primary); margin: 0 0 0.5rem; }
.detail-meta { display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
.status-badge { display: inline-flex; padding: 0.15rem 0.5rem; border-radius: 12px; font-size: 0.7rem; font-weight: 600; }
.meta-item { font-size: 0.8rem; color: var(--text-muted); }
.tabs { display: flex; gap: 0.25rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border-color); }
.tab { padding: 0.6rem 1rem; background: transparent; border: none; color: var(--text-muted); font-size: 0.8rem; font-weight: 600; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; }
.tab.active { color: var(--indigo-light); border-bottom-color: var(--indigo); }
.info-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 1rem; }
.info-card { padding: 1rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); }
.info-label { display: block; font-size: 0.7rem; color: var(--text-muted); margin-bottom: 0.25rem; text-transform: uppercase; letter-spacing: 0.03em; }
.info-value { font-size: 0.9rem; font-weight: 600; color: var(--text-primary); }
.loading-state, .empty-state { display: flex; align-items: center; justify-content: center; min-height: 200px; color: var(--text-muted); }
</style>
