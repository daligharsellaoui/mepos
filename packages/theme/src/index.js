// ============================================================
// mePOS Platform — Design Tokens & Theme System
// ============================================================
// Full dark mode, light mode, auto-detect, persistence, and
// a useTheme() composable for Vue apps.

// ── Theme Modes ──
export const THEME_MODES = {
  DARK: 'dark',
  LIGHT: 'light',
}

const STORAGE_KEY = 'mepos_theme'

// ── Dark Mode Colors ──
export const darkColors = {
  bg: {
    app: '#080b11',
    sidebar: '#0f131f',
    card: '#151a29',
    input: '#0b0d15',
    overlay: 'rgba(0, 0, 0, 0.7)',
    modalBackdrop: 'rgba(0, 0, 0, 0.6)',
    skeleton: 'rgba(255, 255, 255, 0.04)',
  },
  border: {
    default: 'rgba(255, 255, 255, 0.05)',
    hover: 'rgba(255, 255, 255, 0.1)',
    light: 'rgba(255, 255, 255, 0.03)',
  },
  text: {
    primary: '#f8fafc',
    secondary: '#94a3b8',
    muted: '#475569',
    inverse: '#0f172a',
  },
  surface: {
    hover: 'rgba(255, 255, 255, 0.02)',
    active: 'rgba(255, 255, 255, 0.04)',
    raised: '#1e293b',
  },
  accent: {
    indigo: '#6366f1',
    indigoLight: '#818cf8',
    emerald: '#10b981',
    amber: '#f59e0b',
    coral: '#ef4444',
    blue: '#3b82f6',
    purple: '#8b5cf6',
    pink: '#ec4899',
    cyan: '#06b6d4',
  },
  status: {
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    info: '#3b82f6',
    critical: '#dc2626',
  },
  chart: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'],
}

// ── Light Mode Colors ──
export const lightColors = {
  bg: {
    app: '#f1f5f9',
    sidebar: '#ffffff',
    card: '#ffffff',
    input: '#f8fafc',
    overlay: 'rgba(0, 0, 0, 0.3)',
    modalBackdrop: 'rgba(0, 0, 0, 0.25)',
    skeleton: 'rgba(0, 0, 0, 0.06)',
  },
  border: {
    default: 'rgba(0, 0, 0, 0.08)',
    hover: 'rgba(0, 0, 0, 0.15)',
    light: 'rgba(0, 0, 0, 0.04)',
  },
  text: {
    primary: '#0f172a',
    secondary: '#475569',
    muted: '#94a3b8',
    inverse: '#f8fafc',
  },
  surface: {
    hover: 'rgba(0, 0, 0, 0.02)',
    active: 'rgba(0, 0, 0, 0.04)',
    raised: '#e2e8f0',
  },
  accent: {
    indigo: '#6366f1',
    indigoLight: '#818cf8',
    emerald: '#059669',
    amber: '#d97706',
    coral: '#dc2626',
    blue: '#2563eb',
    purple: '#7c3aed',
    pink: '#db2777',
    cyan: '#0891b2',
  },
  status: {
    success: '#059669',
    warning: '#d97706',
    danger: '#dc2626',
    info: '#2563eb',
    critical: '#b91c1c',
  },
  chart: ['#6366f1', '#059669', '#d97706', '#dc2626', '#2563eb', '#7c3aed', '#db2777', '#0891b2'],
}

// ── Shared Tokens (same in both modes) ──
export const spacing = {
  xs: '0.25rem',
  sm: '0.5rem',
  md: '0.75rem',
  lg: '1rem',
  xl: '1.5rem',
  '2xl': '2rem',
  '3xl': '2.5rem',
  '4xl': '3rem',
}

export const radius = {
  sm: '6px',
  md: '10px',
  lg: '14px',
  xl: '20px',
  full: '999px',
}

export const shadows = {
  dark: {
    flat: '0 4px 20px rgba(0, 0, 0, 0.4)',
    elevated: '0 8px 30px rgba(0, 0, 0, 0.5)',
    modal: '0 20px 60px rgba(0, 0, 0, 0.5)',
    glow: '0 4px 20px rgba(99, 102, 241, 0.25)',
    card: '0 2px 8px rgba(0, 0, 0, 0.3)',
  },
  light: {
    flat: '0 2px 8px rgba(0, 0, 0, 0.06)',
    elevated: '0 4px 16px rgba(0, 0, 0, 0.1)',
    modal: '0 10px 40px rgba(0, 0, 0, 0.15)',
    glow: '0 4px 20px rgba(99, 102, 241, 0.2)',
    card: '0 1px 4px rgba(0, 0, 0, 0.05)',
  },
}

export const typography = {
  fontFamily: "'Outfit', sans-serif",
  weights: {
    light: 300,
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
  sizes: {
    xs: '0.7rem',
    sm: '0.8rem',
    base: '0.925rem',
    lg: '1rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.85rem',
    '4xl': '2rem',
    '5xl': '3rem',
    hero: '5rem',
  },
}

export const breakpoints = {
  xs: 320,
  sm: 480,
  md: 600,
  lg: 768,
  xl: 900,
  '2xl': 1024,
  '3xl': 1280,
  '4xl': 1440,
}

export const animations = {
  duration: {
    fast: '0.12s',
    normal: '0.2s',
    slow: '0.3s',
    xslow: '0.5s',
    theme: '0.3s',
  },
  easing: {
    default: 'ease',
    cubic: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },
  keyframes: {
    fadeIn: 'fadeIn',
    slideUp: 'slideUp',
    slideInRight: 'slideInRight',
    skeletonPulse: 'skeletonPulse',
    spin: 'spin',
    statusPulse: 'statusPulse',
    badgePop: 'badgePop',
    themeFade: 'themeFade',
  },
}

export const themeKeyframes = `
@keyframes themeFade {
  from { opacity: 0.6; }
  to { opacity: 1; }
}
`

// ── CSS Variable Generation ──

/**
 * Generate CSS custom properties for a given theme mode
 * @param {'dark'|'light'} mode
 */
export function getThemeVariables(mode) {
  const c = mode === 'light' ? lightColors : darkColors
  const s = mode === 'light' ? shadows.light : shadows.dark

  return `
:root, .theme-${mode} {
  color-scheme: ${mode};

  --bg-app: ${c.bg.app};
  --bg-sidebar: ${c.bg.sidebar};
  --bg-card: ${c.bg.card};
  --bg-input: ${c.bg.input};
  --bg-overlay: ${c.bg.overlay};
  --bg-modal-backdrop: ${c.bg.modalBackdrop};
  --bg-skeleton: ${c.bg.skeleton};
  --bg-surface-hover: ${c.surface.hover};
  --bg-surface-active: ${c.surface.active};
  --bg-surface-raised: ${c.surface.raised};

  --border-color: ${c.border.default};
  --border-hover: ${c.border.hover};
  --border-light: ${c.border.light};

  --text-primary: ${c.text.primary};
  --text-secondary: ${c.text.secondary};
  --text-muted: ${c.text.muted};
  --text-inverse: ${c.text.inverse};

  --indigo: ${c.accent.indigo};
  --indigo-light: ${c.accent.indigoLight};
  --emerald: ${c.accent.emerald};
  --amber: ${c.accent.amber};
  --coral: ${c.accent.coral};
  --blue: ${c.accent.blue};
  --purple: ${c.accent.purple};
  --pink: ${c.accent.pink};
  --cyan: ${c.accent.cyan};

  --success: ${c.status.success};
  --warning: ${c.status.warning};
  --danger: ${c.status.danger};
  --info: ${c.status.info};
  --critical: ${c.status.critical};

  --shadow-flat: ${s.flat};
  --shadow-elevated: ${s.elevated};
  --shadow-modal: ${s.modal};
  --shadow-glow: ${s.glow};
  --shadow-card: ${s.card};

  --font-sans: ${typography.fontFamily};
  --radius-sm: ${radius.sm};
  --radius-md: ${radius.md};
  --radius-lg: ${radius.lg};
  --radius-xl: ${radius.xl};
  --radius-full: ${radius.full};

  --breakpoint-xs: ${breakpoints.xs}px;
  --breakpoint-sm: ${breakpoints.sm}px;
  --breakpoint-md: ${breakpoints.md}px;
  --breakpoint-lg: ${breakpoints.lg}px;
  --breakpoint-xl: ${breakpoints.xl}px;
  --breakpoint-2xl: ${breakpoints['2xl']}px;
  --breakpoint-3xl: ${breakpoints['3xl']}px;
  --breakpoint-4xl: ${breakpoints['4xl']}px;

  --chart-1: ${c.chart[0]};
  --chart-2: ${c.chart[1]};
  --chart-3: ${c.chart[2]};
  --chart-4: ${c.chart[3]};
  --chart-5: ${c.chart[4]};
  --chart-6: ${c.chart[5]};
  --chart-7: ${c.chart[6]};
  --chart-8: ${c.chart[7]};
}`
}

/**
 * Generate all CSS variables (both modes)
 */
export function generateCSSVariables() {
  return `${getThemeVariables('dark')}\n\n${getThemeVariables('light')}`
}

// ── Theme Management ──

/**
 * Get the system-preferred theme
 */
export function getSystemTheme() {
  if (typeof window === 'undefined') return THEME_MODES.DARK
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return THEME_MODES.LIGHT
  }
  return THEME_MODES.DARK
}

/**
 * Get the stored theme preference
 */
export function getStoredTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

/**
 * Get the effective current theme
 */
export function getCurrentTheme() {
  return getStoredTheme() || getSystemTheme()
}

/**
 * Apply a theme to the document with smooth transition
 */
export function applyTheme(mode) {
  const root = document.documentElement

  // Enable theme transition for smooth visual switch
  root.classList.add('theme-transitioning')
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      // Remove both theme classes
      root.classList.remove('theme-dark', 'theme-light')
      // Add the active theme class
      root.classList.add(`theme-${mode}`)
      // Set color-scheme for native elements
      root.style.colorScheme = mode

      // Remove the transition class after the animation completes
      setTimeout(() => {
        root.classList.remove('theme-transitioning')
      }, 350)
    })
  })
}

/**
 * Set and persist a theme
 */
export function setTheme(mode) {
  const resolved = mode === THEME_MODES.LIGHT ? THEME_MODES.LIGHT : THEME_MODES.DARK
  try {
    localStorage.setItem(STORAGE_KEY, resolved)
  } catch { /* unavailable */ }
  applyTheme(resolved)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('theme-changed', { detail: { theme: resolved } }))
  }
  return resolved
}

/**
 * Toggle between dark and light mode
 */
export function toggleTheme() {
  const current = getCurrentTheme()
  const next = current === THEME_MODES.DARK ? THEME_MODES.LIGHT : THEME_MODES.DARK
  return setTheme(next)
}

/**
 * Initialize theme on page load (call once in app bootstrap)
 * Auto-detects system preference, falls back to stored preference
 */
export function initTheme() {
  const stored = getStoredTheme()
  const mode = stored || getSystemTheme()
  applyTheme(mode)

  // Dispatch so composable listeners get the initial value
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('theme-changed', { detail: { theme: mode } }))
  }

  // Listen for system theme changes (when user has no explicit preference)
  if (typeof window !== 'undefined') {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: light)')
    const handler = () => {
      if (!getStoredTheme()) {
        const sysMode = getSystemTheme()
        applyTheme(sysMode)
        window.dispatchEvent(new CustomEvent('theme-changed', { detail: { theme: sysMode } }))
      }
    }
    mediaQuery.addEventListener('change', handler)
  }
}

// ── Vue Composable: useTheme ──

/**
 * Vue composable for reactive theme management
 * Uses dependency injection — the consumer passes Vue's reactivity functions.
 * This works in both ESM and CommonJS contexts.
 *
 * Usage: import { ref, computed, onMounted, onUnmounted } from 'vue'
 *        const { theme, isDark, toggleTheme } = useTheme({ ref, computed, onMounted, onUnmounted })
 */
export function useTheme(vue) {
  if (!vue) {
    // Non-reactive fallback (not in a Vue context)
    const current = getCurrentTheme()
    return {
      theme: { value: current },
      isDark: { value: current === THEME_MODES.DARK },
      isLight: { value: current === THEME_MODES.LIGHT },
      setTheme: (mode) => setTheme(mode),
      toggleTheme: () => toggleTheme(),
    }
  }

  const { ref, computed, onMounted, onUnmounted } = vue

  const theme = ref(getCurrentTheme())

  const isDark = computed(() => theme.value === THEME_MODES.DARK)
  const isLight = computed(() => theme.value === THEME_MODES.LIGHT)

  function handleThemeChange(e) {
    theme.value = e.detail.theme
  }

  onMounted(() => {
    window.addEventListener('theme-changed', handleThemeChange)
  })

  onUnmounted(() => {
    window.removeEventListener('theme-changed', handleThemeChange)
  })

  return {
    theme,
    isDark,
    isLight,
    setTheme: (mode) => setTheme(mode),
    toggleTheme: () => toggleTheme(),
  }
}

export default {
  THEME_MODES,
  darkColors,
  lightColors,
  spacing,
  radius,
  shadows,
  typography,
  breakpoints,
  animations,
  themeKeyframes,
  getThemeVariables,
  generateCSSVariables,
  getSystemTheme,
  getStoredTheme,
  getCurrentTheme,
  applyTheme,
  setTheme,
  toggleTheme,
  initTheme,
  useTheme,
}
