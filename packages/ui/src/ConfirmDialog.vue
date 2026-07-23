<script setup>
import { ref, watch } from 'vue'
import MepsModal from './Modal.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: 'Confirmer' },
  message: { type: String, default: 'Êtes-vous sûr de vouloir effectuer cette action ?' },
  confirmText: { type: String, default: 'Confirmer' },
  cancelText: { type: String, default: 'Annuler' },
  variant: { type: String, default: 'primary' }, // primary, danger
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel'])

function onConfirm() {
  emit('confirm')
}

function onCancel() {
  emit('update:modelValue', false)
  emit('cancel')
}
</script>

<template>
  <MepsModal
    :model-value="modelValue"
    :title="title"
    max-width="400px"
    @update:model-value="emit('update:modelValue', $event)"
    @close="onCancel"
  >
    <p style="color: var(--text-secondary); line-height: 1.6;">
      {{ message }}
    </p>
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
        :disabled="loading"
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
