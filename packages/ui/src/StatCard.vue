<script setup>
import { computed } from 'vue'

const props = defineProps({
  title: { type: String, default: '' },
  value: { type: [String, Number], default: '' },
  unit: { type: String, default: '' },
  icon: { type: String, default: '' }, // SVG icon HTML string
  trend: { type: Number, default: null }, // percentage change, positive=up, negative=down
  trendLabel: { type: String, default: '' },
  description: { type: String, default: '' },
  color: { type: String, default: 'var(--indigo)' }, // accent color
  variant: { type: String, default: 'default' }, // default, compact, bordered
  loading: { type: Boolean, default: false },
})

const trendDirection = computed(() => {
  if (props.trend === null) return ''
  return props.trend >= 0 ? 'up' : 'down'
})

const trendColor = computed(() => {
  if (props.trend === null) return 'var(--text-muted)'
  return props.trend >= 0 ? 'var(--emerald)' : 'var(--coral)'
})

const trendArrow = computed(() => {
  if (props.trend === null) return ''
  const up = '<polyline points="18 15 12 9 6 15"/>'
  const down = '<polyline points="6 9 12 15 18 9"/>'
  return props.trend >= 0 ? up : down
})
</script>

<template>
  <div
    class="stat-card"
    :class="`stat-${variant}`"
  >
    <div class="stat-row">
      <div class="stat-info">
        <div class="stat-header">
          <span class="stat-icon-bg">
            <span
              v-if="icon"
              class="stat-icon"
              v-html="icon"
              :style="{ color }"
            />
          </span>
        </div>
        <div class="stat-title">{{ title }}</div>
        <div
          v-if="loading"
          class="stat-skeleton"
        >
          <div class="skeleton" style="width: 60%; height: 28px;" />
        </div>
        <div
          v-else
          class="stat-value-row"
        >
          <span
            class="stat-value"
            :style="{ color }"
          >{{ value }}</span>
          <span
            v-if="unit"
            class="stat-unit"
          >{{ unit }}</span>
        </div>
        <div
          v-if="trend !== null && !loading"
          class="stat-trend"
          :style="{ color: trendColor }"
        >
          <svg
            class="stat-trend-arrow"
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
            v-html="trendArrow"
          />
          <span class="stat-trend-value">{{ Math.abs(trend) }}%</span>
          <span
            v-if="trendLabel"
            class="stat-trend-label"
          >{{ trendLabel }}</span>
        </div>
        <div
          v-if="description && !loading"
          class="stat-desc"
        >
          {{ description }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stat-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 1.25rem;
  transition: all 0.2s ease;
}

.stat-card:hover {
  border-color: var(--border-hover);
}

.stat-compact {
  padding: 0.875rem;
}

.stat-bordered {
  border-left: 3px solid v-bind(color);
}

.stat-row {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
}

.stat-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.stat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-icon-bg {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  background: rgba(99, 102, 241, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-icon {
  display: flex;
  align-items: center;
}

.stat-title {
  font-size: 0.725rem;
  font-weight: 700;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.stat-value-row {
  display: flex;
  align-items: baseline;
  gap: 0.3rem;
  flex-wrap: wrap;
}

.stat-value {
  font-size: clamp(1.25rem, 3vw, 1.85rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.stat-unit {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.stat-trend {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.8rem;
  font-weight: 600;
  margin-top: 0.15rem;
}

.stat-trend-arrow {
  flex-shrink: 0;
}

.stat-trend-label {
  color: var(--text-muted);
  font-weight: 500;
}

.stat-desc {
  font-size: 0.78rem;
  color: var(--text-secondary);
  line-height: 1.4;
  margin-top: 0.15rem;
}

.stat-skeleton {
  padding: 0.25rem 0;
}
</style>
