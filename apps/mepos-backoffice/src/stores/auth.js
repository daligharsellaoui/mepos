import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api } from '../api'
import { PLATFORM_ROLES, PLATFORM_ROLE_HIERARCHY } from '@mepos/constants'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const token = ref(null)
  const isLoading = ref(false)
  const error = ref(null)

  const isLoggedIn = computed(() => !!user.value && !!token.value)
  const role = computed(() => user.value?.role)

  const isSuperAdmin = computed(() => role.value === PLATFORM_ROLES.SUPER_ADMIN)
  const isSupport = computed(() => role.value && (PLATFORM_ROLE_HIERARCHY[role.value] || 0) >= (PLATFORM_ROLE_HIERARCHY[PLATFORM_ROLES.SUPPORT] || 0))
  const isSales = computed(() => role.value && (PLATFORM_ROLE_HIERARCHY[role.value] || 0) >= (PLATFORM_ROLE_HIERARCHY[PLATFORM_ROLES.SALES] || 0))

  function init() {
    const savedUser = localStorage.getItem('mepos_backoffice_user')
    const savedToken = localStorage.getItem('mepos_backoffice_token')
    if (savedUser && savedToken) {
      user.value = JSON.parse(savedUser)
      token.value = savedToken
    }
  }

  async function login(email, password) {
    isLoading.value = true
    error.value = null
    try {
      const { data: res } = await api.login(email, password)
      if (res.status === 'success') {
        user.value = res.data.user
        token.value = res.data.token
        localStorage.setItem('mepos_backoffice_user', JSON.stringify(user.value))
        localStorage.setItem('mepos_backoffice_token', token.value)
        isLoading.value = false
        return true
      }
      error.value = res.message || 'Invalid credentials'
      isLoading.value = false
      return false
    } catch (err) {
      error.value = err.response?.data?.message || 'Login failed. Check your connection.'
      isLoading.value = false
      return false
    }
  }

  async function logout() {
    user.value = null
    token.value = null
    localStorage.removeItem('mepos_backoffice_user')
    localStorage.removeItem('mepos_backoffice_token')
  }

  return { user, token, isLoading, error, isLoggedIn, role, isSuperAdmin, isSupport, isSales, init, login, logout }
})
