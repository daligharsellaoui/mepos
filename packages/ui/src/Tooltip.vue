<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  text: { type: String, default: '' },
  position: { type: String, default: 'top' }, // top, bottom, left, right
  delay: { type: Number, default: 300 },
  disabled: { type: Boolean, default: false },
})

const isVisible = ref(false)
const tooltipRef = ref(null)
const triggerRef = ref(null)
let showTimer = null
let hideTimer = null

function show() {
  if (props.disabled) return
  clearTimeout(hideTimer)
  showTimer = setTimeout(() => { isVisible.value = true }, props.delay)
}

function hide() {
  clearTimeout(showTimer)
  hideTimer = setTimeout(() => { isVisible.value = false }, 100)
}

const positionStyles = computed(() => {
  if (!isVisible.value) return {}
  return {} // Positioning handled by CSS classes
})

onMounted(() => {})
onUnmounted(() => {
  clearTimeout(showTimer)
  clearTimeout(hideTimer)
})
</script>

<template>
  <div
    ref="triggerRef"
    class="tooltip-wrapper"
    @mouseenter="show"
    @mouseleave="hide"
    @focus="show"
    @blur="hide"
  >
    <slot />
    <Transition name="tooltip-fade">
      <div
        v-if="isVisible && text"
        ref="tooltipRef"
        class="tooltip-bubble"
        :class="`tooltip-${position}`"
        role="tooltip"
      >
        {{ text }}
        <div class="tooltip-arrow" />
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.tooltip-wrapper {
  position: relative;
  display: inline-flex;
  cursor: pointer;
}

.tooltip-bubble {
  position: absolute;
  z-index: 10000;
  padding: 0.4rem 0.75rem;
  background: #1e293b;
  color: #f8fafc;
  font-size: 0.75rem;
  font-weight: 500;
  border-radius: 6px;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  font-family: var(--font-sans);
  line-height: 1.3;
}

.tooltip-arrow {
  position: absolute;
  width: 6px;
  height: 6px;
  background: #1e293b;
  transform: rotate(45deg);
}

/* Top */
.tooltip-top {
  bottom: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
}
.tooltip-top .tooltip-arrow {
  bottom: -3px;
  left: 50%;
  margin-left: -3px;
}

/* Bottom */
.tooltip-bottom {
  top: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
}
.tooltip-bottom .tooltip-arrow {
  top: -3px;
  left: 50%;
  margin-left: -3px;
}

/* Left */
.tooltip-left {
  right: calc(100% + 8px);
  top: 50%;
  transform: translateY(-50%);
}
.tooltip-left .tooltip-arrow {
  right: -3px;
  top: 50%;
  margin-top: -3px;
}

/* Right */
.tooltip-right {
  left: calc(100% + 8px);
  top: 50%;
  transform: translateY(-50%);
}
.tooltip-right .tooltip-arrow {
  left: -3px;
  top: 50%;
  margin-top: -3px;
}

/* Transition */
.tooltip-fade-enter-active,
.tooltip-fade-leave-active {
  transition: opacity 0.12s ease, transform 0.12s ease;
}
.tooltip-fade-enter-from,
.tooltip-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(2px);
}
.tooltip-bottom.tooltip-fade-enter-from,
.tooltip-bottom.tooltip-fade-leave-to {
  transform: translateX(-50%) translateY(-2px);
}
.tooltip-left.tooltip-fade-enter-from,
.tooltip-left.tooltip-fade-leave-to {
  transform: translateY(-50%) translateX(2px);
}
.tooltip-right.tooltip-fade-enter-from,
.tooltip-right.tooltip-fade-leave-to {
  transform: translateY(-50%) translateX(-2px);
}
</style>
