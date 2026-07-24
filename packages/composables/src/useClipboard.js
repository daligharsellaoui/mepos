import { ref, readonly } from 'vue'

/**
 * Composable for copying text to clipboard.
 *
 * @param {number} resetDelay - ms before copied state resets (default: 2000)
 * @returns {{ copy, copied, error }}
 *
 * @example
 * const { copy, copied } = useClipboard()
 * copy('Hello!') // copies to clipboard
 * // copied.value === true for 2 seconds after copy
 */
export function useClipboard(resetDelay = 2000) {
  const copied = ref(false)
  const error = ref(null)
  let timeoutId = null

  async function copy(text) {
    // Reset previous state
    if (timeoutId) clearTimeout(timeoutId)
    error.value = null

    try {
      // Try the modern clipboard API first
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        // Fallback for older browsers / insecure contexts
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      copied.value = true
      timeoutId = setTimeout(() => {
        copied.value = false
      }, resetDelay)
      return true
    } catch (err) {
      error.value = err.message || 'Échec de la copie'
      copied.value = false
      return false
    }
  }

  return {
    copy,
    copied: readonly(copied),
    error: readonly(error),
  }
}
