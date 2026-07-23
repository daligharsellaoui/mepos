<script setup>
const props = defineProps({
  padding: { type: String, default: '1.5rem' },
  hoverable: { type: Boolean, default: false },
  compact: { type: Boolean, default: false },
})
</script>

<template>
  <div
    class="glass-panel"
    :class="{ 'card-hoverable': hoverable, 'supplier-card compact': compact }"
    :style="{ padding: compact ? '0.75rem' : padding }"
  >
    <slot />
  </div>
</template>
