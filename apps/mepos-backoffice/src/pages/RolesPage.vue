<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { renderIcon } from '@mepos/icons'

const roles = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    const { data } = await api.getPlatformRoles()
    roles.value = data.data
  } catch (e) { console.error(e) }
  loading.value = false
})
</script>

<template>
  <div>
    <div class="section-header"><h2 class="section-title">Platform Roles</h2></div>
    <div v-if="loading" class="loading-state">Loading...</div>
    <div v-else class="roles-grid">
      <div v-for="role in roles" :key="role.key" class="role-card">
        <div class="role-icon"><span v-html="renderIcon('shield', 24)" /></div>
        <div class="role-info">
          <h3 class="role-name">{{ role.name }}</h3>
          <span class="role-key">{{ role.key }}</span>
        </div>
        <div class="role-level">Level {{ role.hierarchy }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.section-header { margin-bottom: 1rem; }
.section-title { font-size: 1.1rem; font-weight: 700; color: var(--text-primary); margin: 0; }
.roles-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 0.75rem; }
.role-card { display: flex; align-items: center; gap: 0.75rem; padding: 1rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); }
.role-icon { width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; background: rgba(99,102,241,0.1); border-radius: var(--radius-sm); color: var(--indigo-light); }
.role-info { flex: 1; }
.role-name { font-size: 0.9rem; font-weight: 600; color: var(--text-primary); margin: 0; }
.role-key { font-size: 0.7rem; color: var(--text-muted); }
.role-level { font-size: 0.7rem; font-weight: 600; color: var(--text-muted); padding: 0.15rem 0.4rem; background: rgba(255,255,255,0.05); border-radius: 4px; }
.loading-state { display: flex; align-items: center; justify-content: center; min-height: 200px; color: var(--text-muted); }
</style>
