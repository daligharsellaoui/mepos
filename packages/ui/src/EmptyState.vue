<script setup>
defineProps({
  icon: { type: String, default: '📦' },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  actionLabel: { type: String, default: '' },
  compact: { type: Boolean, default: false },
})

const emit = defineEmits(['action'])
</script>

<template>
  <div
    class="empty-state"
    :class="{ 'empty-state-compact': compact }"
  >
    <div class="empty-state-icon">
      <slot name="icon">
        <svg
          v-if="icon === 'box'"
          xmlns="http://www.w3.org/2000/svg"
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          style="opacity: 0.4;"
        >
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        </svg>
        <span v-else>{{ icon }}</span>
      </slot>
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
    <button
      v-if="actionLabel"
      class="touch-btn"
      style="margin-top: 0.5rem;"
      @click="emit('action')"
    >
      {{ actionLabel }}
    </button>
    <slot />
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 2rem;
  text-align: center;
  gap: 1rem;
  border-radius: var(--radius-lg);
  border: 1px dashed var(--border-color);
  background: rgba(255, 255, 255, 0.01);
}

.empty-state-compact {
  padding: 2rem 1rem;
}

.empty-state-icon {
  font-size: 3rem;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-state-title {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}

.empty-state-compact .empty-state-title {
  font-size: 1rem;
}

.empty-state-desc {
  font-size: 0.875rem;
  color: var(--text-secondary);
  max-width: 360px;
  line-height: 1.5;
  margin: 0;
}
</style>
