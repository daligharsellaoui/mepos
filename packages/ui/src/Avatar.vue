<script setup>
import { computed } from 'vue'

const props = defineProps({
  src: { type: String, default: '' },
  name: { type: String, default: '' },
  size: { type: String, default: 'md' }, // sm, md, lg, xl
  status: { type: String, default: '' }, // online, offline, busy, away
  color: { type: String, default: '' }, // custom background color
})

const sizeMap = {
  sm: { dim: 32, font: '0.7rem' },
  md: { dim: 40, font: '0.85rem' },
  lg: { dim: 48, font: '1rem' },
  xl: { dim: 64, font: '1.3rem' },
}

const dims = computed(() => sizeMap[props.size] || sizeMap.md)

const initials = computed(() => {
  if (!props.name) return '?'
  const parts = props.name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
})

const bgColor = computed(() => {
  if (props.color) return props.color
  // Generate deterministic color from name
  if (!props.name) return 'var(--indigo)'
  const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6']
  let hash = 0
  for (let i = 0; i < props.name.length; i++) {
    hash = props.name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return colors[Math.abs(hash) % colors.length]
})

const statusColors = {
  online: '#10b981',
  offline: '#64748b',
  busy: '#ef4444',
  away: '#f59e0b',
}

const statusColor = computed(() => statusColors[props.status] || 'transparent')
</script>

<template>
  <div
    class="avatar-wrapper"
    :style="{
      width: dims.dim + 'px',
      height: dims.dim + 'px',
    }"
  >
    <img
      v-if="src"
      :src="src"
      :alt="name"
      class="avatar-img"
      :style="{
        width: dims.dim + 'px',
        height: dims.dim + 'px',
      }"
    >
    <div
      v-else
      class="avatar-initials"
      :style="{
        width: dims.dim + 'px',
        height: dims.dim + 'px',
        fontSize: dims.font,
        background: bgColor,
      }"
    >
      {{ initials }}
    </div>
    <span
      v-if="status"
      class="avatar-status"
      :style="{
        width: Math.max(8, dims.dim / 5) + 'px',
        height: Math.max(8, dims.dim / 5) + 'px',
        background: statusColor,
        right: '0px',
        bottom: '0px',
      }"
    />
  </div>
</template>

<style scoped>
.avatar-wrapper {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
}

.avatar-img {
  border-radius: 50%;
  object-fit: cover;
}

.avatar-initials {
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 700;
  letter-spacing: 0.02em;
  user-select: none;
}

.avatar-status {
  position: absolute;
  border-radius: 50%;
  border: 2px solid var(--bg-card);
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.1);
}
</style>
