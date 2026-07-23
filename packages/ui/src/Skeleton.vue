<script setup>
const props = defineProps({
  width: { type: String, default: '100%' },
  height: { type: String, default: '14px' },
  borderRadius: { type: String, default: '4px' },
  variant: { type: String, default: 'text' }, // text, title, avatar, card
})
</script>

<template>
  <div
    v-if="variant === 'card'"
    class="skeleton-card skeleton"
    :style="{ width, height }"
  />
  <div
    v-else-if="variant === 'avatar'"
    class="skeleton-avatar skeleton"
    :style="{ width, height }"
  />
  <div
    v-else
    class="skeleton"
    :style="{ width, height, borderRadius }"
  />
</template>
