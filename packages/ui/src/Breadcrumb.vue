<script setup>
defineProps({
  items: { type: Array, required: true }, // [{ label, to?, icon?, disabled? }]
  separator: { type: String, default: '/' },
})

const emit = defineEmits(['navigate'])

function handleClick(item) {
  if (!item.disabled) {
    if (item.to) emit('navigate', item)
  }
}
</script>

<template>
  <nav class="breadcrumb" aria-label="Breadcrumb">
    <ol class="breadcrumb-list">
      <li
        v-for="(item, i) in items"
        :key="i"
        class="breadcrumb-item"
        :class="{ 'breadcrumb-active': i === items.length - 1 }"
      >
        <span
          v-if="i > 0"
          class="breadcrumb-separator"
          aria-hidden="true"
        >{{ separator }}</span>
        <button
          v-if="item.to || item.onClick"
          class="breadcrumb-link"
          :disabled="item.disabled"
          @click="handleClick(item)"
        >
          <span
            v-if="item.icon"
            class="breadcrumb-icon"
            v-html="item.icon"
          />
          <span>{{ item.label }}</span>
        </button>
        <span
          v-else
          class="breadcrumb-current"
        >
          <span
            v-if="item.icon"
            class="breadcrumb-icon"
            v-html="item.icon"
          />
          <span>{{ item.label }}</span>
        </span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.breadcrumb {
  display: flex;
  align-items: center;
}

.breadcrumb-list {
  display: flex;
  align-items: center;
  list-style: none;
  gap: 0;
  padding: 0;
  margin: 0;
  flex-wrap: wrap;
}

.breadcrumb-item {
  display: flex;
  align-items: center;
}

.breadcrumb-separator {
  color: var(--text-muted);
  margin: 0 0.5rem;
  font-size: 0.85rem;
  user-select: none;
}

.breadcrumb-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background: transparent;
  border: none;
  color: var(--text-secondary);
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  padding: 0.25rem 0.25rem;
  border-radius: var(--radius-sm);
  font-family: var(--font-sans);
  transition: color 0.15s ease;
}

.breadcrumb-link:hover:not(:disabled) {
  color: var(--indigo-light);
}

.breadcrumb-link:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.breadcrumb-current {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--text-primary);
  font-size: 0.85rem;
  font-weight: 600;
}

.breadcrumb-icon {
  display: flex;
  align-items: center;
  font-size: 0.9rem;
}
</style>
