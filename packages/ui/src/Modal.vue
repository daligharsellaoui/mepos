<script setup>
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  isOpen: { type: Boolean, default: undefined },
  title: { type: String, default: '' },
  maxWidth: { type: String, default: '480px' },
  closeOnOverlay: { type: Boolean, default: true },
  showClose: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'close'])

// Support both modelValue (v-model) and isOpen (legacy) patterns
const isVisible = computed({
  get: () => props.isOpen !== undefined ? props.isOpen : props.modelValue,
  set: (val) => {
    if (props.isOpen !== undefined) {
      emit('update:modelValue', val)
    }
    emit('update:modelValue', val)
  }
})

watch(isVisible, (val) => {
  if (val) {
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = ''
  }
})

function close() {
  isVisible.value = false
  emit('close')
}

function onOverlayClick(e) {
  if (props.closeOnOverlay && e.target === e.currentTarget) {
    close()
  }
}

function onKeydown(e) {
  if (e.key === 'Escape' && isVisible.value) {
    close()
  }
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="isVisible"
        class="modal-overlay"
        @click.self="onOverlayClick"
      >
        <Transition name="modal-scale">
          <div
            v-if="isVisible"
            class="modal-content glass-panel"
            :style="{ maxWidth }"
          >
            <div class="modal-header">
              <h2 class="modal-title">
                {{ title }}
              </h2>
              <button
                v-if="showClose"
                class="btn-close"
                aria-label="Fermer"
                @click="close"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div class="modal-body-scroll">
              <slot />
            </div>
            <div
              v-if="$slots.footer"
              class="modal-footer"
            >
              <slot name="footer" />
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--bg-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.modal-content {
  width: 100%;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  max-height: 90dvh;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
}

.modal-title {
  font-size: clamp(1rem, 2.5vw, 1.25rem);
  font-weight: 700;
  margin: 0;
  color: var(--text-primary);
}

.btn-close {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  min-width: 44px;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  transition: all 0.2s;
}

.btn-close:hover {
  color: var(--coral);
  background: rgba(239, 68, 68, 0.08);
}

.modal-body-scroll {
  flex-grow: 1;
  overflow-y: auto;
  max-height: 55dvh;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
  flex-shrink: 0;
}

/* Transitions */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-scale-enter-active {
  transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease;
}

.modal-scale-leave-active {
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.modal-scale-enter-from {
  transform: scale(0.95);
  opacity: 0;
}

.modal-scale-leave-to {
  transform: scale(0.95);
  opacity: 0;
}

/* Mobile responsive */
@media (max-width: 600px) {
  .modal-overlay {
    padding: 0;
    align-items: flex-end;
  }

  .modal-content {
    max-width: 100% !important;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    max-height: 85dvh;
    padding: 1.25rem;
  }

  .modal-body-scroll {
    max-height: 50dvh;
  }

  .modal-footer {
    flex-direction: column;
  }

  .modal-footer .touch-btn {
    width: 100%;
  }
}
</style>
