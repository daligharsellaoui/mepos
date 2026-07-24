<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { MepsIcon } from '@mepos/ui'

const route = useRoute()
const auth = useAuthStore()

const navItems = [
  { path: '/app', label: 'Dashboard', icon: 'dashboard' },
  { path: '/app/inventory', label: 'Stocks', icon: 'inventory' },
  { path: '/app/recipes', label: 'Recettes', icon: 'recipes', cookOnly: true },
  { path: '/app/losses', label: 'Pertes', icon: 'losses' },
  { path: '/app/forecast', label: 'Prévisions', icon: 'forecast', adminOnly: true },
  { path: '/app/transfers', label: 'Transferts', icon: 'transfers' },
  { path: '/app/purchases', label: 'Achats', icon: 'purchases', notForCook: true },
  { path: '/app/settings', label: 'Config', icon: 'settings', adminOnly: true },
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
</script>

<template>
  <nav class="mobile-bottom-nav">
    <router-link
      v-for="item in visibleItems"
      :key="item.path"
      :to="item.path"
      :class="['nav-btn', { active: isActive(item.path) }]"
    >
      <MepsIcon :name="item.icon" :size="18" />
      <span>{{ item.label }}</span>
    </router-link>
  </nav>
</template>
