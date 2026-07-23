<script setup>
defineProps({
  icon: { type: String, default: '📦' },
  title: { type: String, default: 'Aucune donnée' },
  description: { type: String, default: '' },
})
</script>

<template>
  <div class="empty-state">
    <div class="empty-state-icon">
      {{ icon }}
    </div>
    <h3 class="empty-state-title">
      {{ title }}
    </h3>
    <p
      v-if="description"
      class="empty-state-desc"
    >
      {{ description }}
    </p>
    <slot />
  </div>
</template>
