<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const flags = ref([])
const loading = ref(true)

async function fetch() {
  try {
    const { data } = await api.getFeatureFlags()
    flags.value = data.data
  } catch (e) { console.error(e) }
  loading.value = false
}

async function toggle(flag) {
  if (!auth.isSuperAdmin) return
  flag.enabled = !flag.enabled
  try {
    await api.updateFeatureFlag(flag.key, { enabled: flag.enabled })
  } catch {
    flag.enabled = !flag.enabled
  }
}

onMounted(fetch)
</script>

<template>
  <div>
    <div class="section-header">
      <h2 class="section-title">Feature Flags</h2>
      <p class="section-desc">Manage platform-wide feature flags. Changes take effect immediately.</p>
    </div>
    <div v-if="loading" class="loading-state">Loading...</div>
    <div v-else class="flag-list">
      <div v-for="flag in flags" :key="flag.key" class="flag-card">
        <div class="flag-info">
          <div class="flag-header">
            <h3 class="flag-name">{{ flag.name }}</h3>
            <span class="flag-stage" :class="flag.stage">{{ flag.stage }}</span>
          </div>
          <p class="flag-desc">{{ flag.description }}</p>
          <div class="flag-meta">
            <span class="flag-scope">{{ flag.scope }}</span>
            <span class="flag-category">{{ flag.category }}</span>
          </div>
        </div>
        <label class="toggle-switch" :class="{ disabled: !auth.isSuperAdmin }">
          <input type="checkbox" :checked="flag.enabled" :disabled="!auth.isSuperAdmin" @change="toggle(flag)" />
          <span class="toggle-slider" />
        </label>
      </div>
    </div>
  </div>
</template>

<style scoped>
.section-header { margin-bottom: 1rem; }
.section-title { font-size: 1.1rem; font-weight: 700; color: var(--text-primary); margin: 0 0 0.25rem; }
.section-desc { font-size: 0.8rem; color: var(--text-muted); margin: 0; }
.flag-list { display: flex; flex-direction: column; gap: 0.35rem; }
.flag-card { display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); gap: 1rem; }
.flag-info { flex: 1; }
.flag-header { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.15rem; }
.flag-name { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); margin: 0; }
.flag-stage { font-size: 0.6rem; font-weight: 700; padding: 0.1rem 0.35rem; border-radius: 4px; text-transform: uppercase; }
.flag-stage.ga { background: rgba(16,185,129,0.15); color: var(--green); }
.flag-stage.beta { background: rgba(245,158,11,0.15); color: var(--amber); }
.flag-stage.alpha { background: rgba(99,102,241,0.15); color: var(--indigo-light); }
.flag-stage.deprecated { background: rgba(239,68,68,0.15); color: var(--coral); }
.flag-desc { font-size: 0.75rem; color: var(--text-secondary); margin: 0; }
.flag-meta { display: flex; gap: 0.5rem; margin-top: 0.25rem; }
.flag-scope, .flag-category { font-size: 0.65rem; color: var(--text-muted); padding: 0.1rem 0.35rem; background: rgba(255,255,255,0.03); border-radius: 4px; text-transform: capitalize; }
.toggle-switch { position: relative; width: 44px; height: 24px; flex-shrink: 0; }
.toggle-switch.disabled { opacity: 0.5; }
.toggle-switch input { opacity: 0; width: 0; height: 0; }
.toggle-slider { position: absolute; cursor: pointer; inset: 0; background: var(--border-color); border-radius: 24px; transition: 0.2s; }
.toggle-slider::before { content: ''; position: absolute; height: 18px; width: 18px; left: 3px; bottom: 3px; background: white; border-radius: 50%; transition: 0.2s; }
.toggle-switch input:checked + .toggle-slider { background: var(--indigo); }
.toggle-switch input:checked + .toggle-slider::before { transform: translateX(20px); }
.loading-state { display: flex; align-items: center; justify-content: center; min-height: 200px; color: var(--text-muted); }
</style>
