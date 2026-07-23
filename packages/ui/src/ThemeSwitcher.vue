<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useTheme } from '@mepos/theme'

const props = defineProps({
  size: { type: String, default: 'md', validator: v => ['sm', 'md', 'lg'].includes(v) },
  showTooltip: { type: Boolean, default: true },
  pillStyle: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle'])

const { theme, isDark, isLight, toggleTheme } = useTheme({ ref, computed, onMounted, onUnmounted })

const isAnimating = ref(false)

function handleToggle() {
  if (isAnimating.value) return
  isAnimating.value = true
  toggleTheme()
  emit('toggle', theme.value)
  setTimeout(() => { isAnimating.value = false }, 600)
}

const tooltipText = computed(() =>
  isDark.value ? 'Switch to light mode' : 'Switch to dark mode'
)

const pillOffset = computed(() =>
  isDark.value ? '2px' : '26px'
)

const tooltipVisible = ref(false)
let tooltipTimer = null

function showTooltipFn() {
  if (!props.showTooltip) return
  clearTimeout(tooltipTimer)
  tooltipTimer = setTimeout(() => { tooltipVisible.value = true }, 400)
}
function hideTooltipFn() {
  clearTimeout(tooltipTimer)
  tooltipVisible.value = false
}

onUnmounted(() => clearTimeout(tooltipTimer))
</script>

<template>
  <div
    class="theme-switcher"
    :class="[`size-${size}`, { 'pill-style': pillStyle }]"
    @mouseenter="showTooltipFn"
    @mouseleave="hideTooltipFn"
    @focusin="showTooltipFn"
    @focusout="hideTooltipFn"
  >
    <button
      class="theme-toggle-btn"
      :class="{ animating: isAnimating }"
      :aria-label="tooltipText"
      :title="showTooltip ? undefined : tooltipText"
      @click="handleToggle"
    >
      <span class="toggle-track">
        <!-- Orbiting ring glow -->
        <span class="ring-glow" />

        <!-- Moon (appears when dark) / Sun (appears when light) -->
        <span
          class="icon-wrapper"
          :class="{ 'is-dark': isDark, 'is-light': isLight }"
          :style="pillStyle ? { '--tx': pillOffset } : undefined"
        >
          <!-- Sun icon (shown in dark mode, toggling to light) -->
          <svg
            class="theme-icon icon-sun"
            :class="{ visible: isDark }"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="5" />
            <g class="sun-rays">
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </g>
          </svg>

          <!-- Moon icon (shown in light mode, toggling to dark) -->
          <svg
            class="theme-icon icon-moon"
            :class="{ visible: isLight }"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        </span>
      </span>
    </button>

    <!-- Tooltip -->
    <Transition name="tooltip-slide">
      <span
        v-if="tooltipVisible"
        class="theme-tooltip"
      >
        {{ tooltipText }}
      </span>
    </Transition>
  </div>
</template>

<style scoped>
.theme-switcher {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.theme-toggle-btn {
  position: relative;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  outline: none;
  -webkit-tap-highlight-color: transparent;
}

.theme-toggle-btn:focus-visible {
  box-shadow: 0 0 0 2px var(--indigo), 0 0 0 4px rgba(99, 102, 241, 0.25);
}

.toggle-track {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* Ring glow (behind the icon) */
.ring-glow {
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  border: 2px solid var(--border-color);
  transition: all 0.4s ease;
}

.theme-toggle-btn:hover .ring-glow {
  border-color: var(--indigo);
  box-shadow: 0 0 16px rgba(99, 102, 241, 0.2), inset 0 0 16px rgba(99, 102, 241, 0.05);
  transform: scale(1.08);
}

.theme-toggle-btn:active .ring-glow {
  transform: scale(0.95);
}

/* Icon wrapper */
.icon-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.theme-icon {
  position: absolute;
  transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
  opacity: 0;
  transform: scale(0.4) rotate(-90deg);
  color: var(--text-secondary);
}

.theme-icon.visible {
  opacity: 1;
  transform: scale(1) rotate(0deg);
  color: var(--amber);
}

/* Sun special styling */
.icon-sun.visible {
  color: #f59e0b;
  filter: drop-shadow(0 0 6px rgba(245, 158, 11, 0.3));
}

.theme-toggle-btn:hover .icon-sun.visible {
  filter: drop-shadow(0 0 10px rgba(245, 158, 11, 0.5));
  color: #fbbf24;
}

/* Sun rays spinning */
.sun-rays {
  transform-origin: center;
  animation: sunSpin 20s linear infinite;
}

.theme-toggle-btn:hover .sun-rays {
  animation-duration: 8s;
}

@keyframes sunSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* Moon special styling */
.icon-moon.visible {
  color: #818cf8;
  filter: drop-shadow(0 0 6px rgba(99, 102, 241, 0.3));
}

.theme-toggle-btn:hover .icon-moon.visible {
  filter: drop-shadow(0 0 12px rgba(99, 102, 241, 0.5));
  color: #a5b4fc;
}

/* Sizes */
.size-sm .theme-toggle-btn {
  width: 32px;
  height: 32px;
}
.size-sm .theme-icon {
  width: 16px;
  height: 16px;
}
.size-sm .ring-glow {
  inset: -3px;
  border-width: 1.5px;
}

.size-md .theme-toggle-btn {
  width: 40px;
  height: 40px;
}
.size-md .theme-icon {
  width: 20px;
  height: 20px;
}

.size-lg .theme-toggle-btn {
  width: 48px;
  height: 48px;
}
.size-lg .theme-icon {
  width: 24px;
  height: 24px;
}
.size-lg .ring-glow {
  inset: -5px;
  border-width: 2.5px;
}

/* Pill style variant */
.pill-style .theme-toggle-btn {
  border-radius: var(--radius-full);
  width: 52px;
  height: 28px;
  background: var(--bg-surface-raised);
  border: 1px solid var(--border-color);
  transition: all 0.3s ease;
}

.pill-style .toggle-track {
  width: 100%;
  height: 100%;
  border-radius: var(--radius-full);
  justify-content: flex-start;
  padding: 2px;
}

.pill-style .icon-wrapper {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--bg-card);
  box-shadow: 0 1px 4px rgba(0,0,0,0.3);
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
              background 0.3s ease;
}

.pill-style .icon-wrapper.is-dark {
  transform: translateX(2px);
  background: #1e293b;
}

.pill-style .icon-wrapper.is-light {
  transform: translateX(26px);
  background: #ffffff;
}

.pill-style .ring-glow {
  display: none;
}

.pill-style .theme-toggle-btn:hover {
  border-color: var(--indigo);
  box-shadow: 0 0 12px rgba(99, 102, 241, 0.15);
}

/* Animating state - bounce */
.theme-toggle-btn.animating .icon-wrapper {
  animation: iconBounce 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes iconBounce {
  0% { transform: scale(1); }
  40% { transform: scale(1.25); }
  70% { transform: scale(0.9); }
  100% { transform: scale(1); }
}

.pill-style .theme-toggle-btn.animating .icon-wrapper {
  animation: pillBounce 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes pillBounce {
  0% { transform: translateX(var(--tx)) scale(1); }
  40% { transform: translateX(var(--tx)) scale(1.15); }
  100% { transform: translateX(var(--tx)) scale(1); }
}

/* Tooltip */
.theme-tooltip {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  padding: 0.35rem 0.7rem;
  background: #1e293b;
  color: #f8fafc;
  font-size: 0.72rem;
  font-weight: 500;
  white-space: nowrap;
  border-radius: 6px;
  pointer-events: none;
  font-family: var(--font-sans);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 100;
}

.theme-tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  margin-left: -4px;
  border: 4px solid transparent;
  border-top-color: #1e293b;
}

/* Tooltip transition */
.tooltip-slide-enter-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.tooltip-slide-leave-active {
  transition: opacity 0.1s ease, transform 0.1s ease;
}
.tooltip-slide-enter-from,
.tooltip-slide-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(4px);
}
</style>
