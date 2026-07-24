<script setup>
import { ref, onErrorCaptured } from 'vue'

const props = defineProps({
  /** Optional: a function that receives the error and returns a string message */
  errorMessage: {
    type: Function,
    default: null,
  },
})

const error = ref(null)
const errorInfo = ref(null)

onErrorCaptured((err, instance, info) => {
  error.value = err
  errorInfo.value = info
  console.error('[ErrorBoundary]', err, { component: instance, info })
  return false
})

function reload() {
  window.location.reload()
}

function reset() {
  error.value = null
  errorInfo.value = null
}
</script>

<template>
  <div v-if="error">
    <div class="error-boundary-card">
      <div class="error-boundary-icon">⚠️</div>
      <h2 class="error-boundary-title">
        Une erreur est survenue
      </h2>
      <p class="error-boundary-message">
        {{ errorMessage ? errorMessage(error) : (error?.message || 'Erreur inconnue') }}
      </p>
      <div class="error-boundary-actions">
        <button
          class="touch-btn"
          @click="reset"
        >
          Réessayer
        </button>
        <button
          class="touch-btn touch-btn-secondary"
          @click="reload"
        >
          Recharger la page
        </button>
      </div>
    </div>
  </div>
  <slot v-else />
</template>

<style scoped>
.error-boundary-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  padding: 2rem;
  text-align: center;
  gap: 1rem;
}

.error-boundary-icon {
  font-size: 3rem;
}

.error-boundary-title {
  color: var(--coral, #ef4444);
  font-weight: 700;
  font-size: 1.25rem;
  margin: 0;
}

.error-boundary-message {
  color: var(--text-secondary);
  max-width: 400px;
  font-size: 0.875rem;
  line-height: 1.5;
  margin: 0;
}

.error-boundary-actions {
  display: flex;
  gap: 0.75rem;
  margin-top: 0.5rem;
}
</style>
