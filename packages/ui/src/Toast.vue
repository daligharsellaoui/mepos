<script setup>
import { ref, onMounted } from 'vue'
import { renderIcon } from '@mepos/icons'

const props = defineProps({
  toast: { type: Object, required: true },
})

const emit = defineEmits(['close'])
const isVisible = ref(true)

let timer = null

onMounted(() => {
  if (props.toast.duration > 0) {
    timer = setTimeout(() => {
      isVisible.value = false
      setTimeout(() => emit('close'), 300)
    }, props.toast.duration)
  }
})

function close() {
  clearTimeout(timer)
  isVisible.value = false
  setTimeout(() => emit('close'), 300)
}

function iconPath(icon) {
  const paths = {
    'check-circle': '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    'x-circle': '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
    'alert-triangle': '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    'alert-octagon': '<polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  }
  return paths[icon] || paths.info
}

function iconColor() {
  const colors = { success: '#10b981', error: '#ef4444', warning: '#f59e0b', info: '#3b82f6', critical: '#dc2626' }
  const c = colors[props.toast.type] || '#3b82f6'
  return `border-left-color: ${c}; border-color: ${c}20;`
}
</script>

<template>
  <div
    :class="['notification-toast', { 'fade-out': !isVisible }]"
    :style="iconColor()"
  >
    <div
      class="notification-icon"
      :style="`background: ${iconColor()}15; color: ${iconColor()}`"
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="iconPath(toast.icon)" />
    </div>
    <div class="notification-content">
      <div class="notification-title">
        <span>{{ toast.title }}</span>
        <button
          class="notification-close-btn"
          @click="close"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div
        v-if="toast.message"
        class="notification-body"
      >
        {{ toast.message }}
      </div>
    </div>
  </div>
</template>
