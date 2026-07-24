<script setup>
import { computed } from 'vue'
import MepsIcon from './Icon.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  label: { type: String, default: '' },
  id: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  switchMode: { type: Boolean, default: false },
  error: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'change'])

const uid = computed(() => props.id || `meps-cb-${Math.random().toString(36).slice(2, 9)}`)

function handleChange(e) {
  emit('update:modelValue', e.target.checked)
  emit('change', e.target.checked)
}
</script>

<template>
  <label
    class="meps-checkbox"
    :class="{
      'meps-checkbox--checked': modelValue,
      'meps-checkbox--disabled': disabled,
      'meps-checkbox--switch': switchMode,
      'meps-checkbox--error': !!error,
    }"
    :for="uid"
  >
    <input
      :id="uid"
      :checked="modelValue"
      type="checkbox"
      class="meps-checkbox-input"
      :disabled="disabled"
      :required="required"
      @change="handleChange"
    />
    <span class="meps-checkbox-visual">
      <span
        v-if="!switchMode && modelValue"
        class="meps-checkbox-check"
      >
        <MepsIcon name="check" :size="12" stroke-width="3" />
      </span>
    </span>
    <span
      v-if="label"
      class="meps-checkbox-label"
    >
      {{ label }}
    </span>
    <span
      v-if="error"
      class="meps-checkbox-error"
    >
      {{ error }}
    </span>
  </label>
</template>

<style scoped>
.meps-checkbox {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  user-select: none;
  font-family: var(--font-sans);
}

.meps-checkbox--disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.meps-checkbox-input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
  pointer-events: none;
}

/* ── Standard Checkbox ── */
.meps-checkbox-visual {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: 2px solid var(--border-color);
  border-radius: 4px;
  background: var(--bg-input);
  transition: all 0.15s ease;
  flex-shrink: 0;
}

.meps-checkbox:hover .meps-checkbox-visual {
  border-color: var(--border-hover);
}

.meps-checkbox:focus-within .meps-checkbox-visual {
  outline: 2px solid var(--indigo);
  outline-offset: 2px;
}

.meps-checkbox--checked .meps-checkbox-visual {
  background: var(--indigo);
  border-color: var(--indigo);
}

.meps-checkbox--checked:hover .meps-checkbox-visual {
  background: var(--indigo-light);
  border-color: var(--indigo-light);
}

.meps-checkbox--error .meps-checkbox-visual {
  border-color: var(--coral);
}

.meps-checkbox-check {
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

/* ── Toggle Switch ── */
.meps-checkbox--switch .meps-checkbox-visual {
  position: relative;
  width: 40px;
  height: 22px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  border: none;
  transition: background 0.2s ease;
}

.meps-checkbox--switch .meps-checkbox-visual::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 16px;
  height: 16px;
  background: white;
  border-radius: 50%;
  transition: transform 0.2s ease;
}

.meps-checkbox--switch.meps-checkbox--checked .meps-checkbox-visual {
  background: var(--indigo);
}

.meps-checkbox--switch.meps-checkbox--checked .meps-checkbox-visual::after {
  transform: translateX(18px);
}

.meps-checkbox--switch .meps-checkbox-check {
  display: none;
}

/* ── Label ── */
.meps-checkbox-label {
  font-size: 0.925rem;
  font-weight: 500;
  color: var(--text-primary);
}

.meps-checkbox-error {
  font-size: 0.78rem;
  color: var(--coral);
}
</style>
