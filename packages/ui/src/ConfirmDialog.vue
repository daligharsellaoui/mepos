<script setup>
import { ref, computed, watch } from 'vue'
import MepsModal from './Modal.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  isOpen: { type: Boolean, default: undefined },
  title: { type: String, default: 'Confirmer' },
  message: { type: String, default: 'Êtes-vous sûr de vouloir effectuer cette action ?' },
  confirmText: { type: String, default: 'Confirmer' },
  cancelText: { type: String, default: 'Annuler' },
  variant: { type: String, default: 'primary' }, // primary, danger, warning
  loading: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  warnings: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel'])

const isVisible = computed({
  get: () => props.isOpen !== undefined ? props.isOpen : props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

function onConfirm() {
  if (!props.loading && !props.disabled) {
    emit('confirm')
  }
}

function onCancel() {
  isVisible.value = false
  emit('cancel')
}

const btnColor = computed(() => {
  const colors = { danger: 'var(--coral)', warning: 'var(--amber)', primary: 'var(--indigo)' }
  return colors[props.variant] || colors.primary
})
</script>

<template>
  <MepsModal
    :model-value="isVisible"
    :title="title"
    :max-width="warnings.length > 0 ? '480px' : '400px'"
    @update:model-value="isVisible = $event"
    @close="onCancel"
    @keydown.escape="onCancel"
    @keydown.enter="onConfirm"
  >
    <div>
      <p style="color: var(--text-secondary); line-height: 1.6; margin: 0;">
        {{ message }}
      </p>
      <div
        v-if="warnings.length > 0"
        class="confirm-warnings"
      >
        <div
          v-for="(w, i) in warnings"
          :key="i"
          class="confirm-warning-item"
        >
          {{ w }}
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button
        class="touch-btn touch-btn-secondary"
        :disabled="loading"
        @click="onCancel"
      >
        {{ cancelText }}
      </button>
      <button
        :class="['touch-btn', variant === 'danger' ? 'touch-btn-danger' : '']"
        :style="variant === 'warning' ? { background: btnColor } : {}"
        :disabled="loading || disabled"
        @click="onConfirm"
      >
        <span
          v-if="loading"
          class="spinner"
          style="display: inline-block; width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%;"
        />
        {{ loading ? 'Chargement...' : confirmText }}
      </button>
    </div>
  </MepsModal>
</template>

<style scoped>
.confirm-warnings {
  margin-top: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.confirm-warning-item {
  padding: 0.75rem 1rem;
  background: rgba(239, 68, 68, 0.05);
  border: 1px solid rgba(239, 68, 68, 0.15);
  border-radius: var(--radius-md);
  color: var(--coral);
  font-size: 0.85rem;
}
</style>
