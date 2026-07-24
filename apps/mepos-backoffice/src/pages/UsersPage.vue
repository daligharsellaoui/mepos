<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const users = ref([])
const loading = ref(true)
const showForm = ref(false)
const form = ref({ email: '', first_name: '', last_name: '', role: 'support' })

async function fetch() {
  try {
    const { data } = await api.getPlatformUsers()
    users.value = data.data
  } catch (e) { console.error(e) }
  loading.value = false
}

async function createUser() {
  await api.createPlatformUser(form.value)
  showForm.value = false
  form.value = { email: '', first_name: '', last_name: '', role: 'support' }
  fetch()
}

async function deleteUser(id) {
  if (!confirm('Delete this user?')) return
  await api.deletePlatformUser(id)
  fetch()
}

onMounted(fetch)
</script>

<template>
  <div>
    <div class="page-toolbar">
      <div class="toolbar-left"><span class="total-count">{{ users.length }} users</span></div>
      <div class="toolbar-right">
        <button class="btn-primary-sm" @click="showForm = !showForm" v-if="auth.isSuperAdmin">+ Add User</button>
      </div>
    </div>
    <div v-if="showForm" class="form-card">
      <h4 class="form-title">New Platform User</h4>
      <div class="form-row">
        <input v-model="form.email" placeholder="Email" class="form-input" />
        <input v-model="form.first_name" placeholder="First name" class="form-input" />
        <input v-model="form.last_name" placeholder="Last name" class="form-input" />
        <select v-model="form.role" class="form-input">
          <option value="super_admin">Super Admin</option>
          <option value="support">Support</option>
          <option value="sales">Sales</option>
          <option value="finance">Finance</option>
          <option value="developer">Developer</option>
          <option value="read_only">Read Only</option>
        </select>
        <button class="btn-primary-sm" @click="createUser">Create</button>
        <button class="btn-sm" @click="showForm = false">Cancel</button>
      </div>
    </div>
    <div v-if="loading" class="loading-state">Loading...</div>
    <div v-else class="table-container">
      <table class="data-table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last Login</th><th v-if="auth.isSuperAdmin">Actions</th></tr></thead>
        <tbody>
          <tr v-for="u in users" :key="u.id">
            <td class="cell-primary">{{ u.first_name }} {{ u.last_name }}</td>
            <td>{{ u.email }}</td>
            <td>{{ u.role.replace('_', ' ') }}</td>
            <td><span class="status-dot" :class="u.is_active ? 'active' : 'inactive'" />{{ u.is_active ? 'Active' : 'Inactive' }}</td>
            <td>{{ u.last_login_at ? new Date(u.last_login_at).toLocaleDateString() : '-' }}</td>
            <td v-if="auth.isSuperAdmin"><button class="btn-sm btn-danger" @click="deleteUser(u.id)">Delete</button></td>
          </tr>
          <tr v-if="users.length === 0"><td colspan="6" class="empty-cell">No users found</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.page-toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; }
.toolbar-left, .toolbar-right { display: flex; align-items: center; gap: 0.5rem; }
.total-count { font-size: 0.8rem; color: var(--text-muted); }
.btn-primary-sm { padding: 0.4rem 0.75rem; border-radius: var(--radius-md); border: none; background: var(--indigo); color: white; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
.btn-sm { padding: 0.25rem 0.5rem; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background: transparent; color: var(--text-secondary); font-size: 0.7rem; cursor: pointer; }
.btn-danger:hover { border-color: var(--coral); color: var(--coral); }
.form-card { background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 1rem; margin-bottom: 1rem; }
.form-title { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin: 0 0 0.75rem; }
.form-row { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
.form-input { padding: 0.45rem 0.6rem; border-radius: var(--radius-md); border: 1px solid var(--border-color); background: var(--bg-app); color: var(--text-primary); font-size: 0.8rem; outline: none; }
.form-input:focus { border-color: var(--indigo); }
.table-container { background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden; }
.data-table { width: 100%; border-collapse: collapse; }
.data-table th { text-align: left; padding: 0.65rem 0.75rem; font-size: 0.7rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; border-bottom: 1px solid var(--border-color); }
.data-table td { padding: 0.6rem 0.75rem; font-size: 0.8rem; color: var(--text-secondary); border-bottom: 1px solid rgba(255,255,255,0.03); }
.cell-primary { font-weight: 600; color: var(--text-primary); }
.status-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; margin-right: 0.35rem; }
.status-dot.active { background: var(--green); }
.status-dot.inactive { background: var(--text-muted); }
.empty-cell { text-align: center; padding: 2rem !important; color: var(--text-muted); }
.loading-state { display: flex; align-items: center; justify-content: center; min-height: 200px; color: var(--text-muted); }
</style>
