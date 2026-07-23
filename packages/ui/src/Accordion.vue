<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  items: { type: Array, required: true }, // [{ id, title, content?, disabled? }]
  modelValue: { type: [String, Number, Array], default: null }, // single or array of open IDs
  multiple: { type: Boolean, default: false }, // allow multiple open
  bordered: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue'])

function computeOpenIds(val) {
  if (props.multiple) {
    return Array.isArray(val) ? [...val] : val ? [val] : []
  }
  return val ? [val] : []
}

const openIds = ref(computeOpenIds(props.modelValue))

watch(() => props.modelValue, (val) => {
  openIds.value = computeOpenIds(val)
})

function toggle(id) {
  if (props.multiple) {
    const idx = openIds.value.indexOf(id)
    if (idx >= 0) openIds.value.splice(idx, 1)
    else openIds.value.push(id)
    emit('update:modelValue', [...openIds.value])
  } else {
    openIds.value = openIds.value[0] === id ? [] : [id]
    emit('update:modelValue', openIds.value[0] || null)
  }
}

function isOpen(id) {
  return openIds.value.includes(id)
}
</script>

<template>
  <div
    class="accordion"
    :class="{ 'accordion-bordered': bordered }"
  >
    <div
      v-for="item in items"
      :key="item.id"
      class="accordion-item"
      :class="{ 'accordion-open': isOpen(item.id) }"
    >
      <button
        class="accordion-header"
        :disabled="item.disabled"
        :aria-expanded="isOpen(item.id)"
        @click="toggle(item.id)"
      >
        <span class="accordion-title">{{ item.title }}</span>
        <svg
          class="accordion-chevron"
          :class="{ 'chevron-open': isOpen(item.id) }"
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      <Transition name="accordion-collapse">
        <div
          v-if="isOpen(item.id)"
          class="accordion-body"
        >
          <div class="accordion-content">
            <slot
              :name="`item-${item.id}`"
              :item="item"
            >
              {{ item.content }}
            </slot>
          </div>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.accordion {
  display: flex;
  flex-direction: column;
}

.accordion-bordered {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.accordion-bordered .accordion-item + .accordion-item {
  border-top: 1px solid var(--border-color);
}

.accordion-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 1rem 1.25rem;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 0.925rem;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  font-family: var(--font-sans);
  transition: background 0.15s ease;
  min-height: 48px;
}

.accordion-header:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.02);
}

.accordion-header:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.accordion-title {
  flex: 1;
}

.accordion-chevron {
  color: var(--text-secondary);
  transition: transform 0.2s ease;
  flex-shrink: 0;
}

.chevron-open {
  transform: rotate(180deg);
}

.accordion-body {
  overflow: hidden;
}

.accordion-content {
  padding: 0 1.25rem 1rem;
  color: var(--text-secondary);
  font-size: 0.875rem;
  line-height: 1.6;
}

/* Transition */
.accordion-collapse-enter-active {
  animation: accordionIn 0.2s ease;
}
.accordion-collapse-leave-active {
  animation: accordionIn 0.15s ease reverse;
}

@keyframes accordionIn {
  0% { max-height: 0; opacity: 0; }
  100% { max-height: 500px; opacity: 1; }
}
</style>
