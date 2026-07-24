<script setup>
import { provide } from 'vue'
import ToastItem from './ToastItem.vue'
import { MepsIcon } from '@mepos/ui'
import { provideToast } from '@mepos/composables'

const { toasts, addToast, removeToast } = provideToast()

function wrappedAddToast({ type = 'info', title, message, duration = 5000, action }) {
  return addToast(message, type, { title, duration })
}

provide('addToast', wrappedAddToast)
provide('removeToast', removeToast)
</script>

<template>
  <div class="toast-container">
    <ToastItem
      v-for="toast in toasts"
      :key="toast.id"
      :toast="toast"
      @close="removeToast(toast.id)"
    >
      <template #icon>
        <MepsIcon :name="toast.icon" :size="16" />
      </template>
    </ToastItem>
  </div>
  <slot />
</template>

<style scoped>
.toast-container {
  position: fixed;
  top: 1rem;
  right: 1rem;
  z-index: 20000;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  width: 100%;
  max-width: 400px;
  pointer-events: none;
}
</style>
