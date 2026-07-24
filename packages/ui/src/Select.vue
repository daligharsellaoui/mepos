<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  labelKey: { type: String, default: 'label' },
  valueKey: { type: String, default: 'value' },
  size: { type: String, default: 'md', validator: v => ['sm', 'md', 'lg'].includes(v) },
})

const emit = defineEmits(['update:modelValue', 'change', 'blur', 'focus'])

const displayOptions = computed(() => {
  return props.options.map(opt => {
    if (typeof opt === 'string' || typeof opt === 'number') {
      return { label: String(opt), value: opt, disabled: false }
    }
    return {
      label: opt[props.labelKey] ?? opt.label,
      value: opt[props.valueKey] ?? opt.value,
      disabled: !!opt.disabled,
    }
  })
})

function handleChange(e) {
  // Read selected value from displayOptions array, not e.target.value,
  // to preserve non-string types (null, number, etc.)
  const idx = e.target.selectedIndex
  const optIndex = props.placeholder ? idx - 1 : idx
  const selected = displayOptions.value[optIndex]
  const newValue = selected !== undefined ? selected.value : e.target.value
  emit('update:modelValue', newValue)
  emit('change', newValue)
}
</script>

<template>
  <select
    :value="modelValue"
    class="meps-select"
    :class="[`meps-select--${size}`]"
    :disabled="disabled"
    :required="required"
    @change="handleChange"
    @blur="emit('blur', $event)"
    @focus="emit('focus', $event)"
  >
    <option
      v-if="placeholder"
      value=""
      disabled
    >
      {{ placeholder }}
    </option>
    <option
      v-for="opt in displayOptions"
      :key="opt.value"
      :value="opt.value"
      :disabled="opt.disabled"
    >
      <slot
        name="option"
        :option="opt"
        :label="opt.label"
        :value="opt.value"
        :disabled="opt.disabled"
      >
        {{ opt.label }}
      </slot>
    </option>
  </select>
</template>

<style scoped>
.meps-select {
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
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  padding-right: 2.5rem;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.75rem center;
  background-size: 14px;
  cursor: pointer;
}

.meps-select:focus {
  border-color: var(--indigo);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23818cf8' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='18 15 12 9 6 15'%3E%3C/polyline%3E%3C/svg%3E");
}

.meps-select:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.meps-select option {
  background: #0f131f;
  color: var(--text-primary);
}

.meps-select--sm {
  padding: 0.5rem 0.75rem;
  min-height: 36px;
  font-size: 0.85rem;
  padding-right: 2rem;
  background-size: 12px;
}

.meps-select--lg {
  padding: 1rem 1.25rem;
  min-height: 56px;
  font-size: 1.05rem;
  padding-right: 3rem;
  background-size: 16px;
}
</style>
