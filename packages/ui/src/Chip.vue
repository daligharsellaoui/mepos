<template>
  <span :class="['meps-chip', `meps-chip--${variant}`]">
    <slot />
  </span>
</template>

<script setup>
defineProps({
  variant: { type: String, default: 'default' }
})
</script>

