<script setup>
import { ref, watch, onUnmounted } from 'vue'
import MepsIcon from './Icon.vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: 'Rechercher...' },
  disabled: { type: Boolean, default: false },
  debounceMs: { type: Number, default: 300 },
  size: { type: String, default: 'md', validator: v => ['sm', 'md', 'lg'].includes(v) },
  clearable: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'search', 'clear'])

const localValue = ref(props.modelValue)
let debounceTimer = null

watch(() => props.modelValue, (val) => {
  localValue.value = val
})

function handleInput(e) {
  localValue.value = e.target.value
  emit('update:modelValue', localValue.value)

  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    emit('search', localValue.value)
  }, props.debounceMs)
}

function handleClear() {
  localValue.value = ''
  emit('update:modelValue', '')
  emit('search', '')
  emit('clear')
}

function handleKeydown(e) {
  if (e.key === 'Escape') {
    handleClear()
  }
}

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
})
</script>

<template>
  <div
    class="meps-search-input"
    :class="[`meps-search-input--${size}`]"
  >
    <span class="meps-search-input-icon">
      <MepsIcon
        name="search"
        :size="size === 'sm' ? 14 : 18"
      />
    </span>
    <input
      :value="localValue"
      type="text"
      class="meps-search-input-field"
      :placeholder="placeholder"
      :disabled="disabled"
      @input="handleInput"
      @keydown="handleKeydown"
    >
    <button
      v-if="clearable && localValue"
      class="meps-search-input-clear"
      type="button"
      tabindex="-1"
      aria-label="Effacer la recherche"
      @click="handleClear"
    >
      <MepsIcon
        name="x"
        :size="size === 'sm' ? 12 : 16"
      />
    </button>
  </div>
</template>

<style scoped>
.meps-search-input {
  position: relative;
  display: flex;
  align-items: center;
}

.meps-search-input-icon {
  position: absolute;
  left: 0.85rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
  display: flex;
  align-items: center;
}

.meps-search-input-field {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  padding: 0.8rem 1rem;
  padding-left: 2.6rem;
  border-radius: var(--radius-md);
  font-size: 16px;
  font-weight: 500;
  min-height: 48px;
  outline: none;
  font-family: var(--font-sans);
  transition: border-color 0.2s ease;
  width: 100%;
}

.meps-search-input-field:focus {
  border-color: var(--indigo);
}

.meps-search-input-field::placeholder {
  color: var(--text-muted);
  font-weight: 400;
}

.meps-search-input-field:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.meps-search-input-clear {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  transition: color 0.15s, background 0.15s;
  min-width: 28px;
  min-height: 28px;
}

.meps-search-input-clear:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.05);
}

/* Sizes */
.meps-search-input--sm .meps-search-input-field {
  padding: 0.5rem 0.75rem;
  padding-left: 2rem;
  min-height: 36px;
  font-size: 0.85rem;
}

.meps-search-input--sm .meps-search-input-icon {
  left: 0.6rem;
}

.meps-search-input--lg .meps-search-input-field {
  padding: 1rem 1.25rem;
  padding-left: 3rem;
  min-height: 56px;
  font-size: 1.05rem;
}

.meps-search-input--lg .meps-search-input-icon {
  left: 1rem;
}
</style>
