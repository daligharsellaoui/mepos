// ============================================================
// mePOS Platform — Shared Hooks (re-exports composables)
// ============================================================
// Re-exports composables for convenience.
// This package exists to maintain consistency with the target
// structure where both 'hooks' and 'composables' are defined.

export {
  useOffline,
  usePolling,
  useBreakpoint,
  useLocalStorage,
  useOfflineQueue,
  useDebounce,
  useAutoClose,
  useSort,
  useFilters,
} from '@mepos/composables'
