<template>
  <button
    :type="type"
    :disabled="disabled"
    :class="['meps-btn', `meps-btn--${variant}`, `meps-btn--${size}`]"
    @click="$emit('click', $event)"
  >
    <slot />
  </button>
</template>

<script setup>
defineProps({
  type: { type: String, default: 'button' },
  variant: { type: String, default: 'primary' },
  size: { type: String, default: 'md' },
  disabled: { type: Boolean, default: false }
})
defineEmits(['click'])
</script>

