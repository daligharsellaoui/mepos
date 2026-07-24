<script setup>
import { ref } from 'vue'
import { api } from '../api'
import { useRouter } from 'vue-router'

const router = useRouter()
const searchQuery = ref('')
const results = ref([])
const searched = ref(false)

async function search() {
  if (!searchQuery.value) return
  try {
    const { data } = await api.searchSupportTenants(searchQuery.value)
    results.value = data.data
    searched.value = true
  } catch (e) { console.error(e) }
}
</script>

<template>
  <div>
    <div class="support-header">
      <h2 class="section-title">Support Center</h2>
      <p class="section-desc">Search tenants, impersonate users, and access support tools.</p>
    </div>
    <div class="search-section">
      <div class="search-box">
        <input v-model="searchQuery" placeholder="Search tenant by name or subdomain..." class="search-input" @keyup.enter="search" />
        <button class="btn-primary-sm" @click="search">Search</button>
      </div>
      <div v-if="results.length > 0" class="search-results">
        <div v-for="t in results" :key="t.id" class="result-item" @click="router.push(`/tenants/${t.id}`)">
          <div class="result-info">
            <span class="result-name">{{ t.restaurant_name }}</span>
            <span class="result-subdomain">{{ t.subdomain }}.mepos.app</span>
          </div>
          <span class="result-status">{{ t.status }}</span>
        </div>
      </div>
      <div v-else-if="searched" class="no-results">No tenants found</div>
    </div>
  </div>
</template>

<style scoped>
.support-header { margin-bottom: 1.5rem; }
.section-title { font-size: 1.1rem; font-weight: 700; color: var(--text-primary); margin: 0 0 0.25rem; }
.section-desc { font-size: 0.8rem; color: var(--text-muted); margin: 0; }
.search-section { max-width: 600px; }
.search-box { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
.search-input { flex: 1; padding: 0.6rem 0.75rem; border-radius: var(--radius-md); border: 1px solid var(--border-color); background: var(--bg-sidebar); color: var(--text-primary); font-size: 0.85rem; outline: none; }
.search-input:focus { border-color: var(--indigo); }
.btn-primary-sm { padding: 0.5rem 1rem; border-radius: var(--radius-md); border: none; background: var(--indigo); color: white; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
.search-results { display: flex; flex-direction: column; gap: 0.35rem; }
.result-item { display: flex; align-items: center; justify-content: space-between; padding: 0.75rem; background: var(--bg-sidebar); border: 1px solid var(--border-color); border-radius: var(--radius-md); cursor: pointer; }
.result-item:hover { border-color: var(--indigo); }
.result-info { display: flex; flex-direction: column; }
.result-name { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); }
.result-subdomain { font-size: 0.7rem; color: var(--text-muted); }
.result-status { font-size: 0.7rem; text-transform: capitalize; color: var(--text-muted); padding: 0.15rem 0.4rem; background: rgba(255,255,255,0.05); border-radius: 4px; }
.no-results { font-size: 0.85rem; color: var(--text-muted); text-align: center; padding: 2rem; }
</style>
