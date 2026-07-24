<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const notifications = ref([])
const loading = ref(true)
const showForm = ref(false)
const form = ref({ type: 'information', priority: 'medium', title: '', message: '', scope: 'global' })

async function fetch() {
  try {
    const { data } = await api.getNotifications({ limit: 50 })
    notifications.value = data.data
  } catch (e) { console.error(e) }
  loading.value = false
}

async function create() {
  await api.createNotification(form.value)
  showForm.value = false
  form.value = { type: 'information', priority: 'medium', title: '', message: '', scope: 'global' }
  fetch()
}

async function remove(id) {
  if (!confirm('Delete this notification?')) return
  await api.deleteNotification(id)
  fetch()
}

function getPriorityColor(p) {
  switch (p) {
    case 'critical': return 'var(--coral)'
    case 'high': return '#f59e0b'
    case 'medium': return 'var(--amber)'
    case 'low': return 'var(--text-muted)'
    default: return 'var(--text-muted)'
  }
}

onMounted(fetch)
</script>

<template>
  <div>
    <div class="page-toolbar">
      <div class="toolbar-left"><span class="total-count">{{ notifications.length }} notifications</span></div>
      <div class="toolbar-right"><button class="btn-primary-sm" @click="showForm = !showForm">+ Create</button></div>
    </div>
    <div v-if="showForm" class="form-card">
      <h4 class="form-title">New Notification</h4>
      <div class="form-row">
        <input v-model="form.title" placeholder="Title" class="form-input" />
        <input v-model="form.message" placeholder="Message" class="form-input" style="flex:1" />
        <select v-model="form.type" class="form-input"><option value="information">Info</option><option value="warning">Warning</option><option value="error">Error</option></select>
        <select v-model="form.priority" class="form-input"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select>
        <select v-model="form.scope" class="form-input"><option value="global">Global</option><option value="tenant">Tenant</option></select>
        <button class="btn-primary-sm" @click="create">Send</button>
        <button class="btn-sm" @click="showForm = false">Cancel</button>
      </div>
    </div>
    <div v-if="loading" class="loading-state">Loading...</div>
    <div v-else class="notif-list">
      <div v-for="n in notifications" :key="n.id" class="notif-card">
        <div class="notif-indicator" :style="{ background: getPriorityColor(n.priority) }" />
        <div class="notif-content">
          <div class="notif-header">
            <span class="notif-title">{{ n.title }}</span>
            <span class="notif-type">{{ n.type }}</span>
          </div>
          <p v-if="n.message" class="notif-message">{{ n.message }}</p>
          <div class="notif-meta">
            <span class="notif-scope">{{ n.scope }}</span>
            <span class="notif-time">{{ new Date(n.created_at).toLocaleDateString() }}</span>
          </div>
        </div>
        <button v-if="auth.isSuperAdmin" class="notif-delete" @click="remove(n.id)">×</button>
      </div>
      <div v-if="notifications.length === 0" class="empty-state">No notifications</div>
    </div>
  </div>
</template>

<style scoped>
.page-toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; }
.toolbar-left, .toolbar-right { display: flex; align-items: center; gap: 0.5rem; }
.total-count { font-size: 0.8rem; color: var(--text-muted); }
.btn-primary-sm { padding: 0.4rem 0.75rem; border-radius: var(--radius-md); border: none; background: var(--indigo); color: white; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
.btn-sm { padding: 0.25rem 0.5rem; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background: transparent; color: var(--text-secondary); font-size: 0.7rem; cursor: pointer; }
.form-card { background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 1rem; margin-bottom: 1rem; }
.form-title { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin: 0 0 0.75rem; }
.form-row { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; }
.form-input { padding: 0.45rem 0.6rem; border-radius: var(--radius-md); border: 1px solid var(--border-color); background: var(--bg-app); color: var(--text-primary); font-size: 0.8rem; outline: none; }
.notif-list { display: flex; flex-direction: column; gap: 0.5rem; }
.notif-card { display: flex; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); overflow: hidden; }
.notif-indicator { width: 4px; flex-shrink: 0; }
.notif-content { flex: 1; padding: 0.75rem; }
.notif-header { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem; }
.notif-title { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); }
.notif-type { font-size: 0.65rem; padding: 0.1rem 0.35rem; background: rgba(255,255,255,0.05); border-radius: 4px; color: var(--text-muted); text-transform: capitalize; }
.notif-message { font-size: 0.8rem; color: var(--text-secondary); margin: 0.25rem 0; }
.notif-meta { display: flex; gap: 0.75rem; font-size: 0.65rem; color: var(--text-muted); }
.notif-scope { text-transform: capitalize; }
.notif-delete { background: transparent; border: none; color: var(--text-muted); padding: 0.75rem; cursor: pointer; font-size: 1.2rem; }
.notif-delete:hover { color: var(--coral); }
.loading-state, .empty-state { display: flex; align-items: center; justify-content: center; min-height: 200px; color: var(--text-muted); }
</style>
