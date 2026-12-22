<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useAppStore } from '../../stores/app'
import { MepsIcon } from '@mepos/ui'
import logoSrc from '../../assets/sidelogo.png'

const route = useRoute()
const auth = useAuthStore()
const app = useAppStore()

// Map nav item icon names to @mepos/icons names
const iconMap = {
  dashboard: 'dashboard',
  notifications: 'notifications',
  journal: 'journal',
  inventory: 'inventory',
  suppliers: 'suppliers',
  recipes: 'recipes',
  losses: 'losses',
  forecast: 'forecast',
  transfers: 'transfers',
  purchases: 'purchases',
  settings: 'settings',
  agents: 'monitor',
  mappings: 'layers',
  sync: 'refreshCw',
  tenant: 'home',
}

const getRoleText = (role) => {
  switch (role) {
    case 'admin': return 'Administrateur'
    case 'manager': return 'Gérant'
    case 'cook': return 'Cuisinier'
    default: return role
  }
}

const navItems = [
  { path: '/app', label: 'Tableau de Bord', icon: 'dashboard' },
  { path: '/app/notifications', label: 'Notifications', icon: 'notifications' },
  { path: '/app/journal', label: "Journal d'Activité", icon: 'journal', adminOnly: true },
  { path: '/app/inventory', label: 'Inventaire', icon: 'inventory' },
  { path: '/app/suppliers', label: 'Fournisseurs', icon: 'suppliers', notForCook: true },
  { path: '/app/recipes', label: 'Recettes', icon: 'recipes', cookOnly: true },
  { path: '/app/losses', label: 'Pertes & Gâche', icon: 'losses' },
  { path: '/app/analytics', label: 'Écarts & Marges', icon: 'forecast', notForCook: true },
  { path: '/app/forecast', label: 'Prévisions', icon: 'forecast', adminOnly: true },
  { path: '/app/transfers', label: 'Transfert Dépôt', icon: 'transfers' },
  { path: '/app/purchases', label: 'Achats', icon: 'purchases', notForCook: true },
  { path: '/app/settings', label: 'Paramétrage', icon: 'settings', adminOnly: true },
  { path: '/app/agents', label: 'Agents Sync', icon: 'agents', adminOnly: true },
  { path: '/app/mappings', label: 'Mappings', icon: 'mappings', adminOnly: true },
  { path: '/app/sync', label: 'Sync Dashboard', icon: 'sync', adminOnly: true },
  { path: '/app/tenant-settings', label: 'Paramètres Restaurant', icon: 'tenant', adminOnly: true },
]

const visibleItems = computed(() =>
  navItems.filter(item => {
    if (item.adminOnly) return auth.user?.role === 'admin'
    if (item.cookOnly) return auth.user?.role === 'cook'
    if (item.notForCook) return auth.user?.role !== 'cook'
    return true
  })
)

const isActive = (path) => {
  if (path === '/app') return route.path === '/app'
  return route.path === path || route.path.startsWith(path + '/')
}

const handleLogout = async () => {
  await auth.logout()
  window.location.href = '/login'
}
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar-top">
      <div
        class="brand-section"
        style="display: flex; flex-direction: column; gap: 0.4rem; padding-bottom: 1rem; border-bottom: 1px solid var(--border-color);"
      >
        <div style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
          <img :src="logoSrc" alt="mePOS" style="height: 45px;">
          <span class="brand-badge">v2.0</span>
        </div>
      </div>

      <nav class="nav-links">
        <router-link
          v-for="item in visibleItems"
          :key="item.path"
          :to="item.path"
          :class="['nav-btn', { active: isActive(item.path) }]"
        >
          <MepsIcon :name="iconMap[item.icon]" :size="18" />
          <span>{{ item.label }}</span>
        </router-link>
      </nav>
    </div>

    <div class="sidebar-footer">
      <div class="user-profile">
        <div class="user-badge">
          <span class="user-name">{{ auth.user?.first_name }}</span>
          <span :class="['user-role', `user-role-${auth.user?.role}`]">{{ getRoleText(auth.user?.role) }}</span>
        </div>
        <button
          class="btn-logout"
          title="Se déconnecter"
          @click="handleLogout"
        >
          <MepsIcon name="logout" :size="18" />
        </button>
      </div>
    </div>
  </aside>
</template>
