import { defineStore } from 'pinia'
import { ref } from 'vue'

export const usePlatformSettingsStore = defineStore('platformSettings', () => {
  const currency = ref('TND')
  const loaded = ref(false)

  async function load() {
    if (loaded.value) return
    loaded.value = true
  }

  return {
    currency,
    loaded,
    load
  }
})

