<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  type: { type: String, default: 'text' },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  min: { type: [Number, String], default: undefined },
  max: { type: [Number, String], default: undefined },
  step: { type: [Number, String], default: undefined },
  rows: { type: [Number, String], default: undefined },
  autocomplete: { type: String, default: undefined },
  size: { type: String, default: 'md', validator: v => ['sm', 'md', 'lg'].includes(v) },
})

const emit = defineEmits(['update:modelValue', 'blur', 'focus', 'enter'])

const isTextarea = computed(() => props.type === 'textarea')

function handleInput(e) {
  emit('update:modelValue', e.target.value)
}

function handleKeydown(e) {
  if (e.key === 'Enter') {
    emit('enter', e)
  }
}
</script>

<template>
  <textarea
    v-if="isTextarea"
    :value="modelValue"
    class="meps-input"
    :class="[`meps-input--${size}`]"
    :placeholder="placeholder"
    :disabled="disabled"
    :readonly="readonly"
    :required="required"
    :rows="rows || 3"
    @input="handleInput"
    @blur="emit('blur', $event)"
    @focus="emit('focus', $event)"
  />
  <input
    v-else
    :value="modelValue"
    :type="type"
    class="meps-input"
    :class="[`meps-input--${size}`]"
    :placeholder="placeholder"
    :disabled="disabled"
    :readonly="readonly"
    :required="required"
    :min="min"
    :max="max"
    :step="step"
    :autocomplete="autocomplete"
    @input="handleInput"
    @blur="emit('blur', $event)"
    @focus="emit('focus', $event)"
    @keydown="handleKeydown"
  >
</template>

<style scoped>
.meps-input {
  background: var(--bg-input);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  padding: 0.8rem 1rem;
  border-radius: var(--radius-md);
  font-size: 16px;
  font-weight: 500;
  min-height: 48px;
  outline: none;
  font-family: var(--font-sans);
  transition: border-color 0.2s ease;
  width: 100%;
}

.meps-input:focus {
  border-color: var(--indigo);
}

.meps-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.meps-input::placeholder {
  color: var(--text-muted);
  font-weight: 400;
}

.meps-input--sm {
  padding: 0.5rem 0.75rem;
  min-height: 36px;
  font-size: 0.85rem;
}

.meps-input--lg {
  padding: 1rem 1.25rem;
  min-height: 56px;
  font-size: 1.05rem;
}

.meps-input--error {
  border-color: var(--coral);
}

.meps-input--error:focus {
  border-color: var(--coral);
  box-shadow: 0 0 0 1px var(--coral);
}

textarea.meps-input {
  resize: vertical;
  line-height: 1.5;
}
</style>
