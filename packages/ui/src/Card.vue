<script setup>
const props = defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  padding: { type: String, default: '1.5rem' },
  hoverable: { type: Boolean, default: false },
  compact: { type: Boolean, default: false },
  style: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['click'])
</script>

<template>
  <div
    class="glass-panel"
    :class="{ 'card-hoverable': hoverable, 'supplier-card compact': compact }"
    :style="{
      padding: compact ? '0.75rem' : padding,
      cursor: hoverable ? 'pointer' : undefined,
      ...style
    }"
    @click="hoverable && emit('click')"
  >
    <div
      v-if="title || subtitle || $slots.actions"
      class="card-header"
    >
      <div class="card-header-text">
        <h3
          v-if="title"
          class="card-title"
        >
          {{ title }}
        </h3>
        <p
          v-if="subtitle"
          class="card-subtitle"
        >
          {{ subtitle }}
        </p>
      </div>
      <div
        v-if="$slots.actions"
        class="card-actions"
      >
        <slot name="actions" />
      </div>
    </div>
    <slot />
  </div>
</template>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1rem;
  gap: 1rem;
}

.card-header-text {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.card-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}

.card-subtitle {
  font-size: 0.8rem;
  color: var(--text-secondary);
  margin: 0;
}

.card-actions {
  display: flex;
  gap: 0.5rem;
  flex-shrink: 0;
}
</style>
