<script setup>
import { computed } from 'vue'

const props = defineProps({
  width: { type: [String, Number], default: '100%' },
  height: { type: [String, Number], default: '14px' },
  borderRadius: { type: String, default: '' },
  variant: { type: String, default: 'text' }, // text, title, avatar, card, circle
})

const resolvedStyle = computed(() => ({
  width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
  borderRadius: props.borderRadius || (props.variant === 'circle' || props.variant === 'avatar' ? '50%' : props.variant === 'card' ? 'var(--radius-lg)' : '4px'),
}))
</script>

<template>
  <div
    v-if="variant === 'card'"
    class="skeleton-card skeleton"
    :style="resolvedStyle"
  />
  <div
    v-else-if="variant === 'avatar' || variant === 'circle'"
    class="skeleton-avatar skeleton"
    :style="resolvedStyle"
  />
  <div
    v-else-if="variant === 'title'"
    class="skeleton-title skeleton"
    :style="resolvedStyle"
  />
  <div
    v-else
    class="skeleton-text skeleton"
    :style="resolvedStyle"
  />
</template>
