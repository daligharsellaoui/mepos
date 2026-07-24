import { ref, computed, onMounted, onUnmounted } from 'vue'

/**
 * Composable for responsive breakpoint detection
 */
export function useBreakpoint() {
  const width = ref(window.innerWidth)

  function handleResize() {
    width.value = window.innerWidth
  }

  onMounted(() => window.addEventListener('resize', handleResize))
  onUnmounted(() => window.removeEventListener('resize', handleResize))

  const isMobile = computed(() => width.value < 600)
  const isTablet = computed(() => width.value >= 600 && width.value < 900)
  const isDesktop = computed(() => width.value >= 900)
  const isLargeDesktop = computed(() => width.value >= 1440)

  return { width, isMobile, isTablet, isDesktop, isLargeDesktop }
}
