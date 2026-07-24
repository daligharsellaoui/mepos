// ============================================================
// mePOS Platform — Shared Vue Composables
// ============================================================
// Core utilities
export { useOffline } from './useOffline.js'
export { usePolling } from './usePolling.js'
export { useBreakpoint } from './useBreakpoint.js'
export { useDebounce } from './useDebounce.js'
export { useAutoClose } from './useAutoClose.js'

// State management
export { useLocalStorage } from './useLocalStorage.js'
export { useOfflineQueue } from './useOfflineQueue.js'
export { useSort } from './useSort.js'
export { useFilters } from './useFilters.js'
export { usePagination } from './usePagination.js'
export { useSearch } from './useSearch.js'

// UI interactions
export {
  useToast,
  provideToast,
  useSuccessToast,
  useErrorToast,
  useWarningToast,
  useInfoToast,
} from './useToast.js'
export { useModal, useConfirm } from './useModal.js'
export { useClipboard } from './useClipboard.js'
