import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/print',
    name: 'Print',
    component: () => import('../pages/PrintPage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../pages/LoginPage.vue'),
  },
  {
    path: '/',
    component: () => import('../layouts/PosLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'Dashboard',
        component: () => import('../pages/DashboardPage.vue'),
      },
      {
        path: 'orders',
        name: 'Orders',
        component: () => import('../pages/OrderPage.vue'),
      },
      {
        path: 'tables',
        name: 'Tables',
        component: () => import('../pages/TablePage.vue'),
      },
      {
        path: 'kitchen',
        name: 'Kitchen',
        component: () => import('../pages/KitchenPage.vue'),
      },
      {
        path: 'payments',
        name: 'Payments',
        component: () => import('../pages/PaymentPage.vue'),
      },
      {
        path: 'customers',
        name: 'Customers',
        component: () => import('../pages/CustomerPage.vue'),
      },
      {
        path: 'register',
        name: 'Register',
        component: () => import('../pages/RegisterPage.vue'),
      },
      {
        path: 'reports',
        name: 'Reports',
        component: () => import('../pages/ReportPage.vue'),
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('../pages/SettingsPage.vue'),
        meta: { requiresAdmin: true },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('mepos_token')
  if (to.meta.requiresAuth && !token) {
    next('/login')
  } else if (to.path === '/login' && token) {
    next('/')
  } else {
    next()
  }
})

export default router
