import { ref, readonly } from 'vue'

/**
 * Composable for managing modal open/close state.
 *
 * @param {boolean} initial - Initial open state (default: false)
 * @returns {{ isOpen, open, close, toggle }}
 *
 * @example
 * const { isOpen, open, close } = useModal()
 * // Template: <Modal :is-open="isOpen" @close="close">
 */
export function useModal(initial = false) {
  const isOpen = ref(initial)

  function open() {
    isOpen.value = true
  }

  function close() {
    isOpen.value = false
  }

  function toggle() {
    isOpen.value = !isOpen.value
  }

  return {
    isOpen: readonly(isOpen),
    open,
    close,
    toggle,
  }
}

/**
 * Composable for managing a confirm dialog state.
 * Promisified: call confirm() and await the boolean result.
 *
 * @returns {{ isOpen, title, message, variant, confirmLabel, cancelLabel, confirm, cancel, reset }}
 *
 * @example
 * const dialog = useConfirm()
 *
 * async function handleDelete() {
 *   const ok = await dialog.confirm({
 *     title: 'Supprimer ?',
 *     message: 'Cette action est irréversible.',
 *     variant: 'danger',
 *   })
 *   if (ok) await deleteItem()
 * }
 */
export function useConfirm() {
  const isOpen = ref(false)
  const title = ref('')
  const message = ref('')
  const variant = ref('primary')
  const confirmLabel = ref('Confirmer')
  const cancelLabel = ref('Annuler')
  const loading = ref(false)

  let resolvePromise = null

  function confirm(options = {}) {
    title.value = options.title || 'Confirmer'
    message.value = options.message || 'Êtes-vous sûr ?'
    variant.value = options.variant || 'primary'
    confirmLabel.value = options.confirmLabel || 'Confirmer'
    cancelLabel.value = options.cancelLabel || 'Annuler'
    loading.value = false
    isOpen.value = true

    return new Promise((resolve) => {
      resolvePromise = resolve
    })
  }

  function onConfirm() {
    isOpen.value = false
    if (resolvePromise) {
      resolvePromise(true)
      resolvePromise = null
    }
  }

  function onCancel() {
    isOpen.value = false
    if (resolvePromise) {
      resolvePromise(false)
      resolvePromise = null
    }
  }

  function reset() {
    isOpen.value = false
    title.value = ''
    message.value = ''
    variant.value = 'primary'
    confirmLabel.value = 'Confirmer'
    cancelLabel.value = 'Annuler'
    loading.value = false
    if (resolvePromise) {
      resolvePromise(false)
      resolvePromise = null
    }
  }

  return {
    isOpen: readonly(isOpen),
    title: readonly(title),
    message: readonly(message),
    variant: readonly(variant),
    confirmLabel: readonly(confirmLabel),
    cancelLabel: readonly(cancelLabel),
    loading: readonly(loading),
    confirm,
    onConfirm,
    onCancel,
    reset,
  }
}
