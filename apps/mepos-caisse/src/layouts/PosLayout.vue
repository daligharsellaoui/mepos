<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { renderIcon } from '@mepos/icons'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const navItems = [
  { path: '/', label: 'Dashboard', icon: 'dashboard' },
  { path: '/orders', label: 'Orders', icon: 'purchases' },
  { path: '/tables', label: 'Tables', icon: 'grid' },
  { path: '/kitchen', label: 'Kitchen', icon: 'box' },
  { path: '/payments', label: 'Payments', icon: 'tag' },
  { path: '/customers', label: 'Customers', icon: 'users' },
  { path: '/register', label: 'Register', icon: 'database' },
  { path: '/reports', label: 'Reports', icon: 'barChart' },
  { path: '/settings', label: 'Settings', icon: 'settings', adminOnly: true },
]

const visibleItems = computed(() =>
  navItems.filter(item => !item.adminOnly || auth.user?.role === 'admin')
)

const isActive = (path) => {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

const iconMap = {
  dashboard: 'dashboard',
  orders: 'purchases',
  grid: 'barChart',
  tables: 'barChart',
  kitchen: 'box',
  payments: 'tag',
  customers: 'users',
  register: 'database',
  reports: 'barChart',
  settings: 'settings',
}
</script>

<template>
  <div class="pos-container">
    <!-- Sidebar -->
    <aside class="pos-sidebar">
      <div class="pos-brand">
        <span class="pos-brand-icon">●</span>
        <span class="pos-brand-text">mePOS</span>
        <span class="pos-brand-badge">CAISSE</span>
      </div>

      <nav class="pos-nav">
        <router-link
          v-for="item in visibleItems"
          :key="item.path"
          :to="item.path"
          :class="['pos-nav-item', { active: isActive(item.path) }]"
        >
          <span class="pos-nav-icon" v-html="renderIcon(iconMap[item.icon] || item.icon, 20)" />
          <span class="pos-nav-label">{{ item.label }}</span>
        </router-link>
      </nav>

      <div class="pos-sidebar-footer">
        <div class="pos-user">
          <div class="pos-user-avatar">{{ auth.user?.first_name?.charAt(0) || '?' }}</div>
          <div class="pos-user-info">
            <span class="pos-user-name">{{ auth.user?.first_name }}</span>
            <span class="pos-user-role">{{ auth.user?.role }}</span>
          </div>
        </div>
        <button
          class="pos-logout-btn"
          @click="auth.logout()"
          title="Logout"
          v-html="renderIcon('logout', 18)"
        />
      </div>
    </aside>

    <!-- Main Content -->
    <main class="pos-main">
      <router-view />
    </main>

    <!-- Mobile Bottom Nav -->
    <nav class="pos-mobile-nav">
      <router-link
        v-for="item in visibleItems.slice(0, 5)"
        :key="item.path"
        :to="item.path"
        :class="['pos-mobile-item', { active: isActive(item.path) }]"
      >
        <span v-html="renderIcon(iconMap[item.icon] || item.icon, 18)" />
        <span>{{ item.label }}</span>
      </router-link>
    </nav>
  </div>
</template>

<style scoped>
.pos-container {
  display: grid;
  grid-template-columns: 72px 1fr;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  background: var(--bg-app);
}

.pos-sidebar {
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1rem 0;
  gap: 0.5rem;
  z-index: 10;
}

.pos-brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  padding: 0.5rem;
  margin-bottom: 0.5rem;
}

.pos-brand-icon {
  font-size: 1.5rem;
  color: var(--indigo);
}

.pos-brand-text {
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: -0.02em;
}

.pos-brand-badge {
  font-size: 0.5rem;
  font-weight: 700;
  padding: 0.1rem 0.3rem;
  background: rgba(99, 102, 241, 0.15);
  color: var(--indigo-light);
  border-radius: 3px;
}

.pos-nav {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  flex: 1;
  width: 100%;
  padding: 0 0.5rem;
}

.pos-nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  padding: 0.5rem 0;
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  text-decoration: none;
  transition: all 0.15s ease;
  width: 100%;
  cursor: pointer;
}

.pos-nav-item:hover {
  color: var(--text-primary);
  background: rgba(255,255,255,0.03);
}

.pos-nav-item.active {
  color: var(--indigo-light);
  background: rgba(99,102,241,0.08);
}

.pos-nav-label {
  font-size: 0.55rem;
  font-weight: 600;
  text-align: center;
  line-height: 1.1;
}

.pos-sidebar-footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  width: 100%;
  border-top: 1px solid var(--border-color);
}

.pos-user {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
}

.pos-user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--indigo);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8rem;
  font-weight: 700;
}

.pos-user-info {
  display: none;
}

.pos-logout-btn {
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 0.25rem;
  border-radius: var(--radius-sm);
}

.pos-logout-btn:hover {
  color: var(--coral);
  background: rgba(239,68,68,0.1);
}

.pos-main {
  overflow-y: auto;
  padding: 1.5rem;
}

.pos-mobile-nav {
  display: none;
}

@media (max-width: 900px) {
  .pos-container {
    grid-template-columns: 1fr;
    grid-template-rows: 1fr 64px;
  }
  .pos-sidebar {
    display: none;
  }
  .pos-mobile-nav {
    display: flex;
    background: var(--bg-sidebar);
    border-top: 1px solid var(--border-color);
    justify-content: space-around;
    align-items: center;
    padding: 0.25rem 0;
    z-index: 10;
  }
  .pos-mobile-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.1rem;
    padding: 0.25rem 0.5rem;
    color: var(--text-secondary);
    text-decoration: none;
    font-size: 0.6rem;
    font-weight: 600;
  }
  .pos-mobile-item.active {
    color: var(--indigo-light);
  }
}
</style>
