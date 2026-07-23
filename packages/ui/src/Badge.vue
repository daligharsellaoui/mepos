<script setup>
const props = defineProps({
  variant: { type: String, default: 'info' }, // success, warn, danger, info
})
</script>

<template>
  <span class="badge" :class="`badge-${variant}`">
    <slot />
  </span>
</template>
