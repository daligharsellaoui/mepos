<script setup>
const props = defineProps({
  label: { type: String, default: '' },
  required: { type: Boolean, default: false },
  error: { type: String, default: '' },
  helpText: { type: String, default: '' },
  stacked: { type: Boolean, default: true },
})
</script>

<template>
  <div
    class="meps-form-group"
    :class="{
      'meps-form-group--error': !!error,
      'meps-form-group--inline': !stacked,
    }"
  >
    <label
      v-if="label"
      class="meps-form-label"
      :class="{ 'meps-form-label--required': required }"
    >
      {{ label }}
      <span
        v-if="required"
        class="meps-form-required"
      >*</span>
    </label>

    <slot />

    <p
      v-if="helpText && !error"
      class="meps-form-help"
    >
      {{ helpText }}
    </p>
    <p
      v-if="error"
      class="meps-form-error"
    >
      {{ error }}
    </p>
  </div>
</template>

<style scoped>
.meps-form-group {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin-bottom: 1.25rem;
}

.meps-form-group--inline {
  flex-direction: row;
  align-items: center;
  gap: 0.75rem;
}

.meps-form-group--inline .meps-form-label {
  flex-shrink: 0;
  margin-bottom: 0;
}

.meps-form-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.meps-form-required {
  color: var(--coral);
  margin-left: 2px;
}

.meps-form-help {
  font-size: 0.78rem;
  color: var(--text-muted);
  line-height: 1.4;
  margin-top: 1px;
}

.meps-form-error {
  font-size: 0.78rem;
  color: var(--coral);
  line-height: 1.4;
  margin-top: 1px;
  display: flex;
  align-items: center;
  gap: 0.35rem;
}
</style>
