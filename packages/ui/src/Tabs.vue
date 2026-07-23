<script setup>
import { ref, computed, watch, nextTick } from 'vue'

const props = defineProps({
  tabs: { type: Array, required: true }, // [{ id, label, icon?, disabled? }]
  modelValue: { type: [String, Number], default: '' },
  variant: { type: String, default: 'underline' }, // underline, pills, buttons
})

const emit = defineEmits(['update:modelValue'])
const activeId = computed(() => props.modelValue || props.tabs[0]?.id)
const tabsRef = ref(null)
const indicatorStyle = ref({})

function select(tab) {
  if (tab.disabled) return
  emit('update:modelValue', tab.id)
}

watch(activeId, async () => {
  await nextTick()
  updateIndicator()
}, { flush: 'post' })

function updateIndicator() {
  if (props.variant !== 'underline' || !tabsRef.value) return
  const activeEl = tabsRef.value.querySelector(`[data-tab-id="${activeId.value}"]`)
  if (!activeEl) return
  const parent = tabsRef.value
  indicatorStyle.value = {
    width: `${activeEl.offsetWidth}px`,
    transform: `translateX(${activeEl.offsetLeft}px)`,
  }
}
</script>

<template>
  <div
    ref="tabsRef"
    class="tabs-container"
    :class="`tabs-${variant}`"
    role="tablist"
  >
    <button
      v-for="tab in tabs"
      :key="tab.id"
      :data-tab-id="tab.id"
      class="tab-item"
      :class="{
        'tab-active': tab.id === activeId,
        'tab-disabled': tab.disabled,
      }"
      :disabled="tab.disabled"
      role="tab"
      :aria-selected="tab.id === activeId"
      @click="select(tab)"
    >
      <span
        v-if="tab.icon"
        class="tab-icon"
        v-html="tab.icon"
      />
      <span>{{ tab.label }}</span>
    </button>
    <div
      v-if="variant === 'underline'"
      class="tab-indicator"
      :style="indicatorStyle"
    />
  </div>
</template>

<style scoped>
.tabs-container {
  display: flex;
  position: relative;
  gap: 0;
  border-bottom: 1px solid var(--border-color);
}

.tab-item {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.75rem 1.25rem;
  background: transparent;
  border: none;
  color: var(--text-secondary);
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  font-family: var(--font-sans);
  transition: color 0.15s ease;
  position: relative;
  min-height: 44px;
}

.tab-item:hover:not(.tab-disabled) {
  color: var(--text-primary);
}

.tab-active {
  color: var(--indigo-light);
}

.tab-disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.tab-icon {
  display: flex;
  align-items: center;
  font-size: 1rem;
}

/* Underline variant */
.tabs-underline .tab-indicator {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 2px;
  background: var(--indigo);
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  border-radius: 2px 2px 0 0;
}

/* Pills variant */
.tabs-pills {
  gap: 0.25rem;
  border-bottom: none;
}

.tabs-pills .tab-item {
  border-radius: var(--radius-md);
  padding: 0.5rem 1rem;
}

.tabs-pills .tab-active {
  background: rgba(99, 102, 241, 0.12);
  color: var(--indigo-light);
}

/* Buttons variant */
.tabs-buttons {
  gap: 0.25rem;
  border-bottom: none;
}

.tabs-buttons .tab-item {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 0.5rem 1.25rem;
}

.tabs-buttons .tab-active {
  background: var(--indigo);
  color: white;
  border-color: transparent;
}
</style>
