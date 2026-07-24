<script setup>
import { ref, computed, onMounted } from 'vue'

const props = defineProps({
  // Object-based API
  toast: { type: Object, default: null },
  // Individual prop API (legacy/Stock compat)
  id: { type: [String, Number], default: null },
  type: { type: String, default: 'info' },
  title: { type: String, default: '' },
  message: { type: String, default: '' },
  duration: { type: Number, default: 5000 },
})

const emit = defineEmits(['close'])

const isVisible = ref(true)
let timer = null

const resolved = computed(() => {
  if (props.toast) return props.toast
  return {
    id: props.id,
    type: props.type,
    title: props.title,
    message: props.message,
    duration: props.duration,
  }
})

const typeColors = {
  success: { icon: 'check', color: 'var(--emerald)', border: 'rgba(16, 185, 129, 0.2)' },
  error: { icon: 'x-circle', color: 'var(--coral)', border: 'rgba(239, 68, 68, 0.2)' },
  warning: { icon: 'alert-triangle', color: 'var(--amber)', border: 'rgba(245, 158, 11, 0.2)' },
  info: { icon: 'info', color: 'var(--blue)', border: 'rgba(59, 130, 246, 0.2)' },
  critical: { icon: 'alert-octagon', color: 'var(--critical)', border: 'rgba(220, 38, 38, 0.2)' },
}

const config = computed(() => typeColors[resolved.value.type] || typeColors.info)

function iconPath() {
  const paths = {
    'check': '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    'x-circle': '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
    'alert-triangle': '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    'info': '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    'alert-octagon': '<polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  }
  return paths[config.value.icon] || paths.info
}

onMounted(() => {
  if (resolved.value.duration > 0) {
    timer = setTimeout(() => {
      isVisible.value = false
      setTimeout(() => emit('close', resolved.value.id), 300)
    }, resolved.value.duration)
  }
})

function close() {
  clearTimeout(timer)
  isVisible.value = false
  setTimeout(() => emit('close', resolved.value.id), 300)
}
</script>

<template>
  <div
    :class="['notification-toast', { 'fade-out': !isVisible }]"
    :style="{
      borderLeft: `4px solid ${config.color}`,
      borderColor: config.border,
    }"
  >
    <div
      class="notification-icon"
      :style="{ background: `${config.color}15`, color: config.color }"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        v-html="iconPath()"
      />
    </div>
    <div class="notification-content">
      <div class="notification-title">
        <span>{{ resolved.title }}</span>
        <button
          class="notification-close-btn"
          @click="close"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <div
        v-if="resolved.message"
        class="notification-body"
      >
        {{ resolved.message }}
      </div>
    </div>
  </div>
</template>
