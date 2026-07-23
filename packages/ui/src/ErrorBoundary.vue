<script setup>
import { ref, onErrorCaptured } from 'vue'

const error = ref(null)
const errorInfo = ref(null)

onErrorCaptured((err, instance, info) => {
  error.value = err
  errorInfo.value = info
  console.error('[ErrorBoundary]', err, info)
  return false
})

function reset() {
  error.value = null
  errorInfo.value = null
}
</script>

<template>
  <div v-if="error">
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; padding: 2rem; text-align: center; gap: 1rem;">
      <div style="font-size: 3rem;">⚠️</div>
      <h2 style="color: var(--text-primary); font-weight: 700;">
        Une erreur est survenue
      </h2>
      <p style="color: var(--text-secondary); max-width: 400px;">
        {{ error.message || 'Erreur inconnue' }}
      </p>
      <button
        class="touch-btn"
        @click="reset"
      >
        Réessayer
      </button>
    </div>
  </div>
  <slot v-else />
</template>
