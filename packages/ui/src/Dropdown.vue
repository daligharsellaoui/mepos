<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  items: { type: Array, required: true }, // [{ key, label, icon?, danger?, disabled?, divider? }]
  placement: { type: String, default: 'bottom-end' }, // bottom-start, bottom-end, top-start, top-end
  label: { type: String, default: 'Actions' },
  trigger: { type: String, default: 'click' }, // click, hover
  closeOnSelect: { type: Boolean, default: true },
  width: { type: String, default: 'auto' },
})

const emit = defineEmits(['update:modelValue', 'select'])
const isOpen = ref(props.modelValue)
const menuRef = ref(null)
const triggerRef = ref(null)

watch(() => props.modelValue, (val) => { isOpen.value = val })
watch(isOpen, (val) => emit('update:modelValue', val))

function toggle() {
  isOpen.value = !isOpen.value
}

function open() { isOpen.value = true }
function close() { isOpen.value = false }

function handleSelect(item) {
  if (item.disabled || item.divider) return
  emit('select', item.key || item)
  if (props.closeOnSelect) close()
}

function handleClickOutside(e) {
  if (!isOpen.value) return
  const target = e.target
  if (menuRef.value && triggerRef.value &&
      !menuRef.value.contains(target) &&
      !triggerRef.value.contains(target)) {
    close()
  }
}

function onKeydown(e) {
  if (e.key === 'Escape') close()
}

let hoverTimer = null
function onMouseEnter() {
  if (props.trigger === 'hover') {
    clearTimeout(hoverTimer)
    open()
  }
}
function onMouseLeave() {
  if (props.trigger === 'hover') {
    hoverTimer = setTimeout(close, 200)
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  document.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', onKeydown)
  clearTimeout(hoverTimer)
})
</script>

<template>
  <div
    class="dropdown-wrapper"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
  >
    <div
      ref="triggerRef"
      class="dropdown-trigger"
      @click="toggle"
    >
      <slot name="trigger">
        <button class="touch-btn touch-btn-secondary touch-btn-sm">
          {{ label }}
          <svg
            class="dropdown-chevron"
            :class="{ 'chevron-up': isOpen }"
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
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
      </slot>
    </div>

    <Transition name="dropdown">
      <div
        v-if="isOpen"
        ref="menuRef"
        class="dropdown-menu"
        :class="`dropdown-${placement}`"
        :style="{ minWidth: width }"
      >
        <template
          v-for="(item, i) in items"
          :key="item.key || i"
        >
          <div
            v-if="item.divider"
            class="dropdown-divider"
          />
          <button
            v-else
            class="dropdown-item"
            :class="{
              'is-danger': item.danger,
              'is-disabled': item.disabled,
            }"
            :disabled="item.disabled"
            @click="handleSelect(item)"
          >
            <span
              v-if="item.icon"
              class="dropdown-item-icon"
              v-html="item.icon"
            />
            <span class="dropdown-item-label">{{ item.label }}</span>
            <span
              v-if="item.checked !== undefined"
              class="dropdown-item-check"
            >
              <svg
                v-if="item.checked"
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
          </button>
        </template>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.dropdown-wrapper {
  position: relative;
  display: inline-flex;
}

.dropdown-trigger {
  cursor: pointer;
}

.dropdown-chevron {
  transition: transform 0.2s ease;
}
.chevron-up {
  transform: rotate(180deg);
}

.dropdown-menu {
  position: absolute;
  z-index: 1000;
  min-width: 180px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
  padding: 0.35rem;
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 60vh;
  overflow-y: auto;
}

/* Placement */
.dropdown-bottom-end {
  top: calc(100% + 4px);
  right: 0;
}
.dropdown-bottom-start {
  top: calc(100% + 4px);
  left: 0;
}
.dropdown-top-end {
  bottom: calc(100% + 4px);
  right: 0;
}
.dropdown-top-start {
  bottom: calc(100% + 4px);
  left: 0;
}

.dropdown-divider {
  height: 1px;
  background: var(--border-color);
  margin: 0.25rem 0;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.55rem 0.75rem;
  background: transparent;
  border: none;
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  width: 100%;
  font-family: var(--font-sans);
  transition: background 0.12s ease;
  min-height: 36px;
  white-space: nowrap;
}

.dropdown-item:hover:not(.is-disabled) {
  background: rgba(255, 255, 255, 0.04);
}

.dropdown-item.is-danger {
  color: var(--coral);
}
.dropdown-item.is-danger:hover:not(.is-disabled) {
  background: rgba(239, 68, 68, 0.08);
}

.dropdown-item.is-disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.dropdown-item-icon {
  display: flex;
  align-items: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.dropdown-item-label {
  flex: 1;
}

.dropdown-item-check {
  margin-left: auto;
  color: var(--indigo-light);
}

/* Transition */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.12s ease, transform 0.12s ease;
}
.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
