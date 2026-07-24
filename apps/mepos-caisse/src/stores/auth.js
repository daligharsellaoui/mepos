// ============================================================
// mePOS Caisse — Authentication Store
// ============================================================
import { defineStore } from 'pinia'
import { createApiClient, handleResponse } from '@mepos/api-client'
import {
  getStoredToken,
  getStoredUser,
  storeSession,
  clearSession,
  isAdmin,
} from '@mepos/auth'

const api = createApiClient()

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: getStoredUser(),
    token: getStoredToken(),
    loading: false,
    error: null,
  }),

  getters: {
    isLoggedIn: (state) => !!state.token && !!state.user,
    isAdmin: (state) => isAdmin(state.user),
    userDisplayName: (state) => {
      if (!state.user) return ''
      return state.user.first_name || state.user.username || 'User'
    },
    userRoleLabel: (state) => {
      if (!state.user) return ''
      const labels = { admin: 'Admin', manager: 'Manager', cook: 'Cook' }
      return labels[state.user.role] || state.user.role
    },
  },

  actions: {
    async login(username, password) {
      this.loading = true
      this.error = null
      try {
        const response = await api.post('/auth/login', { username, password })
        const res = handleResponse(response)
        if (res.status === 'success') {
          const { user, token } = res.data
          storeSession(user, token)
          this.user = user
          this.token = token
          return true
        }
        this.error = res.message || 'Échec de connexion'
        return false
      } catch (err) {
        this.error = err.response?.data?.message || err.message || 'Erreur de connexion'
        return false
      } finally {
        this.loading = false
      }
    },

    logout() {
      clearSession()
      this.user = null
      this.token = null
    },
  },
})

export default useAuthStore
