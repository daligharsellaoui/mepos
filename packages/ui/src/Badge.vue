<script setup>
const props = defineProps({
  variant: { type: String, default: 'info' }, // success, warn, danger, info, neutral
  size: { type: String, default: 'md' }, // sm, md
  style: { type: Object, default: () => ({}) },
})
</script>

<template>
  <span
    class="badge"
    :class="[`badge-${variant}`, size === 'sm' ? 'badge-sm' : '']"
    :style="style"
  >
    <slot />
  </span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.65rem;
  border-radius: 4px;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.badge-sm {
  padding: 0.15rem 0.45rem;
  font-size: 0.65rem;
}

.badge-success {
  background: rgba(16, 185, 129, 0.1);
  color: var(--emerald);
  border: 1px solid rgba(16, 185, 129, 0.15);
}

.badge-warn {
  background: rgba(245, 158, 11, 0.1);
  color: var(--amber);
  border: 1px solid rgba(245, 158, 11, 0.15);
}

.badge-danger {
  background: rgba(239, 68, 68, 0.1);
  color: var(--coral);
  border: 1px solid rgba(239, 68, 68, 0.15);
}

.badge-info {
  background: rgba(59, 130, 246, 0.1);
  color: var(--blue);
  border: 1px solid rgba(59, 130, 246, 0.15);
}

.badge-neutral {
  background: rgba(255, 255, 255, 0.03);
  color: var(--text-secondary);
  border: 1px solid var(--border-color);
}
</style>
