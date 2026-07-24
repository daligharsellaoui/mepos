import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../pages/LoginPage.vue'),
  },
  {
    path: '/',
    component: () => import('../layouts/BackofficeLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'Dashboard', component: () => import('../pages/DashboardPage.vue'), meta: { title: 'Dashboard', icon: 'dashboard' } },
      { path: 'tenants', name: 'Tenants', component: () => import('../pages/TenantsPage.vue'), meta: { title: 'Tenants', icon: 'users' } },
      { path: 'tenants/:id', name: 'TenantDetails', component: () => import('../pages/TenantDetailsPage.vue'), meta: { title: 'Tenant Details' } },
      { path: 'subscriptions', name: 'Subscriptions', component: () => import('../pages/SubscriptionsPage.vue'), meta: { title: 'Subscriptions', icon: 'tag' } },
      { path: 'plans', name: 'Plans', component: () => import('../pages/PlansPage.vue'), meta: { title: 'Plans', icon: 'columns' } },
      { path: 'users', name: 'Users', component: () => import('../pages/UsersPage.vue'), meta: { title: 'Users', icon: 'user' } },
      { path: 'roles', name: 'Roles', component: () => import('../pages/RolesPage.vue'), meta: { title: 'Roles', icon: 'shield' } },
      { path: 'agents', name: 'Agents', component: () => import('../pages/AgentsPage.vue'), meta: { title: 'Agents', icon: 'database' } },
      { path: 'products', name: 'Products', component: () => import('../pages/ProductsPage.vue'), meta: { title: 'Products', icon: 'box' } },
      { path: 'analytics', name: 'Analytics', component: () => import('../pages/AnalyticsPage.vue'), meta: { title: 'Platform Analytics', icon: 'barChart' } },
      { path: 'notifications', name: 'Notifications', component: () => import('../pages/NotificationsPage.vue'), meta: { title: 'Notifications', icon: 'bell' } },
      { path: 'support', name: 'Support', component: () => import('../pages/SupportPage.vue'), meta: { title: 'Support', icon: 'messageCircle' } },
      { path: 'audit-logs', name: 'AuditLogs', component: () => import('../pages/AuditLogsPage.vue'), meta: { title: 'Audit Logs', icon: 'journal' } },
      { path: 'system-health', name: 'SystemHealth', component: () => import('../pages/SystemHealthPage.vue'), meta: { title: 'System Health', icon: 'activity' } },
      { path: 'feature-flags', name: 'FeatureFlags', component: () => import('../pages/FeatureFlagsPage.vue'), meta: { title: 'Feature Flags', icon: 'sliders' } },
      { path: 'ai-usage', name: 'AiUsage', component: () => import('../pages/AiUsagePage.vue'), meta: { title: 'AI Usage', icon: 'cpu' } },
      { path: 'settings', name: 'Settings', component: () => import('../pages/SettingsPage.vue'), meta: { title: 'Settings', icon: 'settings' } },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('mepos_backoffice_token')
  if (to.meta.requiresAuth && !token) {
    next('/login')
  } else if (to.path === '/login' && token) {
    next('/')
  } else {
    next()
  }
})

export default router
