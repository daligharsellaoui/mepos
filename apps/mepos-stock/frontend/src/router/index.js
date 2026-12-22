import { createRouter, createWebHistory } from 'vue-router'
import { canAccessRoute } from '@mepos/permissions'
import { getStoredUser, getStoredToken } from '@mepos/auth'

const routes = [
  {
    path: '/',
    name: 'Landing',
    component: () => import('../views/LandingPage.vue')
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/LoginPage.vue')
  },
  {
    path: '/app',
    component: () => import('../layouts/AppShell.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('../views/DashboardView.vue')
      },
      {
        path: 'suppliers',
        name: 'Suppliers',
        component: () => import('../views/SuppliersView.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'suppliers/:id',
        name: 'SupplierDetails',
        component: () => import('../views/SupplierDetailsView.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'inventory',
        name: 'Inventory',
        component: () => import('../views/InventoryView.vue')
      },
      {
        path: 'losses',
        name: 'Losses',
        component: () => import('../views/LossTrackerView.vue')
      },
      {
        path: 'transfers',
        name: 'Transfers',
        component: () => import('../views/StockTransferView.vue')
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('../views/SettingsView.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'tenant-settings',
        name: 'TenantSettings',
        component: () => import('../views/TenantSettings.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'agents',
        name: 'Agents',
        component: () => import('../views/AgentManagement.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'forecast',
        name: 'Forecast',
        component: () => import('../views/ForecastView.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'analytics',
        name: 'Analytics',
        component: () => import('../views/AnalyticsView.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'sync',
        name: 'SyncDashboard',
        component: () => import('../views/SyncDashboard.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'mappings',
        name: 'Mappings',
        component: () => import('../views/ProductMappingView.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'recipes',
        name: 'Recipes',
        component: () => import('../views/RecipesView.vue'),
        meta: { cookOnly: true }
      },
      {
        path: 'notifications',
        name: 'NotificationCenter',
        component: () => import('../views/NotificationCenter.vue')
      },
      {
        path: 'journal',
        name: 'ActivityJournal',
        component: () => import('../views/ActivityJournalView.vue'),
        meta: { requiresAdmin: true }
      },
      {
        path: 'notifications/preferences',
        name: 'NotificationPreferences',
        component: () => import('../views/NotificationPreferences.vue')
      },
      {
        path: 'purchases',
        name: 'Purchases',
        component: () => import('../views/PurchaseOrdersView.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'batches',
        name: 'Batches',
        component: () => import('../views/BatchManagementView.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'inventory-counts',
        name: 'InventoryCounts',
        component: () => import('../views/InventoryCountView.vue'),
        meta: { requiresAuth: true }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Navigation guard using @mepos/permissions
router.beforeEach((to, from, next) => {
  const user = getStoredUser()
  const token = getStoredToken()

  // Require auth but not logged in → redirect to login
  if (to.meta.requiresAuth && !token) {
    return next('/login')
  }

  // Already logged in on login page → redirect to app
  if (to.path === '/login' && token) {
    return next('/app')
  }

  // Use @mepos/permissions to check route access
  if (user && !canAccessRoute(user, to.meta)) {
    return next('/app')
  }

  next()
})

export default router
