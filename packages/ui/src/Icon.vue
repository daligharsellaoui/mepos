<script setup>
import { computed } from 'vue'
import { ICONS } from '@mepos/icons'

const props = defineProps({
  name: {
    type: String,
    required: true,
    validator: (val) => {
      if (import.meta.env.DEV && !ICONS[val]) {
        console.warn(`[MepsIcon] Unknown icon: "${val}". Available icons: ${Object.keys(ICONS).join(', ')}`)
      }
      return true
    },
  },
  size: { type: [Number, String], default: 18 },
  strokeWidth: { type: [Number, String], default: 2 },
  color: { type: String, default: 'currentColor' },
})

const iconPath = computed(() => ICONS[props.name] || '')
</script>

<template>
  <svg
    v-if="iconPath"
    xmlns="http://www.w3.org/2000/svg"
    :width="Number(size)"
    :height="Number(size)"
    viewBox="0 0 24 24"
    fill="none"
    :stroke="color"
    :stroke-width="Number(strokeWidth)"
    stroke-linecap="round"
    stroke-linejoin="round"
    v-html="iconPath"
  />
</template>
