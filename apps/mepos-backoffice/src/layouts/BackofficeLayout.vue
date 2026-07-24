<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { renderIcon } from '@mepos/icons'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const sidebarCollapsed = ref(false)
const showMobileSidebar = ref(false)

const navSections = [
  {
    label: 'Main',
    items: [
      { path: '/', label: 'Dashboard', icon: 'dashboard' },
      { path: '/tenants', label: 'Tenants', icon: 'users' },
      { path: '/subscriptions', label: 'Subscriptions', icon: 'tag' },
      { path: '/plans', label: 'Plans', icon: 'columns' },
    ],
  },
  {
    label: 'Platform',
    items: [
      { path: '/users', label: 'Users', icon: 'user' },
      { path: '/roles', label: 'Roles', icon: 'shield' },
      { path: '/agents', label: 'Agents', icon: 'database' },
      { path: '/products', label: 'Products', icon: 'box' },
      { path: '/feature-flags', label: 'Feature Flags', icon: 'sliders' },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      { path: '/analytics', label: 'Analytics', icon: 'barChart' },
      { path: '/system-health', label: 'System Health', icon: 'activity' },
      { path: '/audit-logs', label: 'Audit Logs', icon: 'journal' },
      { path: '/ai-usage', label: 'AI Usage', icon: 'cpu' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { path: '/notifications', label: 'Notifications', icon: 'bell' },
      { path: '/support', label: 'Support', icon: 'messageCircle' },
      { path: '/settings', label: 'Settings', icon: 'settings' },
    ],
  },
]

const isActive = (path) => {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

const currentTitle = computed(() => {
  return route.meta?.title || 'Dashboard'
})

async function handleLogout() {
  await auth.logout()
  router.push('/login')
}

function getInitials() {
  if (!auth.user) return '?'
  const f = (auth.user.first_name || '')[0]
  const l = (auth.user.last_name || '')[0]
  return f + l
}

onMounted(() => {
  auth.init()
})
</script>

<template>
  <div class="bo-container" :class="{ 'sidebar-collapsed': sidebarCollapsed }">
    <aside class="bo-sidebar">
      <div class="bo-brand" @click="router.push('/')">
        <span class="bo-brand-dot">●</span>
        <span class="bo-brand-text" v-show="!sidebarCollapsed">mePOS</span>
        <span class="bo-brand-badge" v-show="!sidebarCollapsed">Backoffice</span>
      </div>

      <nav class="bo-nav">
        <div v-for="section in navSections" :key="section.label" class="bo-nav-section">
          <div class="bo-nav-section-label" v-show="!sidebarCollapsed">{{ section.label }}</div>
          <router-link
            v-for="item in section.items"
            :key="item.path"
            :to="item.path"
            :class="['bo-nav-item', { active: isActive(item.path) }]"
          >
            <span class="bo-nav-icon" v-html="renderIcon(item.icon, 20)" />
            <span class="bo-nav-label" v-show="!sidebarCollapsed">{{ item.label }}</span>
          </router-link>
        </div>
      </nav>

      <div class="bo-sidebar-footer">
        <div class="bo-user">
          <div class="bo-user-avatar">{{ getInitials() }}</div>
          <div class="bo-user-info" v-show="!sidebarCollapsed">
            <span class="bo-user-name">{{ auth.user?.first_name }} {{ auth.user?.last_name }}</span>
            <span class="bo-user-role">{{ auth.user?.role }}</span>
          </div>
        </div>
        <button class="bo-collapse-btn" @click="sidebarCollapsed = !sidebarCollapsed" title="Toggle sidebar">
          <span v-html="renderIcon(sidebarCollapsed ? 'chevronRight' : 'chevronLeft', 16)" />
        </button>
      </div>
    </aside>

    <div class="bo-main">
      <header class="bo-topbar">
        <div class="bo-topbar-left">
          <button class="bo-mobile-menu-btn" @click="showMobileSidebar = true">
            <span v-html="renderIcon('menu', 20)" />
          </button>
          <h1 class="bo-page-title">{{ currentTitle }}</h1>
        </div>
        <div class="bo-topbar-right">
          <button class="bo-topbar-btn" @click="handleLogout" title="Logout">
            <span v-html="renderIcon('logout', 18)" />
          </button>
        </div>
      </header>

      <main class="bo-content">
        <router-view />
      </main>
    </div>

    <!-- Mobile sidebar overlay -->
    <div v-if="showMobileSidebar" class="bo-mobile-overlay" @click="showMobileSidebar = false" />
    <aside v-if="showMobileSidebar" class="bo-mobile-sidebar">
      <div class="bo-mobile-sidebar-header">
        <span class="bo-brand-dot">●</span>
        <span class="bo-brand-text">mePOS Backoffice</span>
        <button class="bo-mobile-close" @click="showMobileSidebar = false">
          <span v-html="renderIcon('close', 20)" />
        </button>
      </div>
      <nav class="bo-nav">
        <div v-for="section in navSections" :key="section.label" class="bo-nav-section">
          <div class="bo-nav-section-label">{{ section.label }}</div>
          <router-link
            v-for="item in section.items"
            :key="item.path"
            :to="item.path"
            :class="['bo-nav-item', { active: isActive(item.path) }]"
            @click="showMobileSidebar = false"
          >
            <span class="bo-nav-icon" v-html="renderIcon(item.icon, 20)" />
            <span class="bo-nav-label">{{ item.label }}</span>
          </router-link>
        </div>
      </nav>
    </aside>
  </div>
</template>

<style scoped>
.bo-container {
  display: grid;
  grid-template-columns: 260px 1fr;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  background: var(--bg-app);
  transition: grid-template-columns 0.2s ease;
}
.bo-container.sidebar-collapsed {
  grid-template-columns: 64px 1fr;
}
.bo-sidebar {
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  z-index: 10;
}
.bo-brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem 1rem 0.75rem;
  cursor: pointer;
  border-bottom: 1px solid var(--border-color);
  min-height: 56px;
}
.bo-brand-dot { font-size: 1.5rem; color: var(--indigo); }
.bo-brand-text { font-size: 0.9rem; font-weight: 800; color: var(--text-primary); }
.bo-brand-badge { font-size: 0.55rem; font-weight: 700; padding: 0.1rem 0.35rem; background: rgba(99,102,241,0.15); color: var(--indigo-light); border-radius: 3px; }
.bo-nav { flex: 1; padding: 0.5rem; overflow-y: auto; }
.bo-nav-section { margin-bottom: 0.5rem; }
.bo-nav-section-label { font-size: 0.6rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); padding: 0.5rem 0.75rem 0.25rem; }
.bo-nav-item {
  display: flex; align-items: center; gap: 0.5rem;
  padding: 0.5rem 0.75rem; border-radius: var(--radius-md);
  color: var(--text-secondary); text-decoration: none; cursor: pointer;
  transition: all 0.15s ease; margin-bottom: 1px;
}
.bo-nav-item:hover { color: var(--text-primary); background: rgba(255,255,255,0.03); }
.bo-nav-item.active { color: var(--indigo-light); background: rgba(99,102,241,0.08); }
.bo-nav-icon { display: flex; align-items: center; flex-shrink: 0; width: 20px; justify-content: center; }
.bo-nav-label { font-size: 0.8rem; font-weight: 500; white-space: nowrap; }
.bo-sidebar-footer {
  display: flex; align-items: center; justify-content: space-between;
  padding: 0.75rem; border-top: 1px solid var(--border-color); gap: 0.5rem;
}
.bo-user { display: flex; align-items: center; gap: 0.5rem; overflow: hidden; }
.bo-user-avatar { width: 32px; height: 32px; border-radius: 50%; background: var(--indigo); color: white; display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 700; flex-shrink: 0; }
.bo-user-info { display: flex; flex-direction: column; overflow: hidden; }
.bo-user-name { font-size: 0.75rem; font-weight: 600; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bo-user-role { font-size: 0.6rem; color: var(--text-muted); text-transform: capitalize; }
.bo-collapse-btn { background: transparent; border: 1px solid var(--border-color); color: var(--text-muted); cursor: pointer; padding: 0.25rem; border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.bo-collapse-btn:hover { color: var(--text-primary); }

.bo-main { display: flex; flex-direction: column; overflow: hidden; }
.bo-topbar {
  display: flex; align-items: center; justify-content: space-between;
  height: 56px; padding: 0 1.5rem;
  background: var(--bg-sidebar); border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
}
.bo-topbar-left { display: flex; align-items: center; gap: 0.75rem; }
.bo-mobile-menu-btn { display: none; background: transparent; border: none; color: var(--text-secondary); cursor: pointer; padding: 0.25rem; }
.bo-page-title { font-size: 1rem; font-weight: 700; color: var(--text-primary); margin: 0; }
.bo-topbar-right { display: flex; align-items: center; gap: 0.5rem; }
.bo-topbar-btn { background: transparent; border: none; color: var(--text-secondary); cursor: pointer; padding: 0.4rem; border-radius: var(--radius-sm); }
.bo-topbar-btn:hover { color: var(--coral); background: rgba(239,68,68,0.1); }
.bo-content { flex: 1; overflow-y: auto; padding: 1.5rem; }

.bo-mobile-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 100; }
.bo-mobile-sidebar { display: none; position: fixed; top: 0; left: 0; bottom: 0; width: 280px; background: var(--bg-sidebar); z-index: 101; overflow-y: auto; border-right: 1px solid var(--border-color); }
.bo-mobile-sidebar-header { display: flex; align-items: center; gap: 0.5rem; padding: 1rem; border-bottom: 1px solid var(--border-color); }
.bo-mobile-close { margin-left: auto; background: transparent; border: none; color: var(--text-secondary); cursor: pointer; }

@media (max-width: 768px) {
  .bo-container { grid-template-columns: 1fr !important; }
  .bo-sidebar { display: none; }
  .bo-mobile-menu-btn { display: flex !important; }
  .bo-mobile-overlay { display: block; }
  .bo-mobile-sidebar { display: flex; flex-direction: column; }
}
</style>
