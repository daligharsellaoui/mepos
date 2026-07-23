<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'

const props = defineProps({
  type: { type: String, default: 'bar' }, // bar, line, doughnut, area
  data: { type: Object, required: true }, // { labels: [], datasets: [{ label, data, backgroundColor?, borderColor? }] }
  options: { type: Object, default: () => ({}) },
  height: { type: String, default: '250px' },
  width: { type: String, default: '100%' },
  loading: { type: Boolean, default: false },
  colors: { type: Array, default: () => ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'] },
})

const chartRef = ref(null)
const isEmpty = computed(() => !props.data?.labels?.length)

// ── Pure SVG Chart Engine (no external dependencies) ──

const containerWidth = ref(400)
const containerHeight = ref(250)

const padding = { top: 20, right: 20, bottom: 40, left: 50 }
const chartWidth = computed(() => Math.max(50, containerWidth.value - padding.left - padding.right))
const chartHeight = computed(() => Math.max(50, containerHeight.value - padding.top - padding.bottom))

const maxValue = computed(() => {
  let max = 0
  props.data.datasets?.forEach(ds => {
    ds.data.forEach(v => { if (v > max) max = v })
  })
  return max || 1
})

const yLabels = computed(() => {
  const steps = 5
  const labels = []
  for (let i = 0; i <= steps; i++) {
    labels.push(Math.round((maxValue.value / steps) * (steps - i)))
  }
  return labels
})

const barWidth = computed(() => {
  if (!props.data?.labels?.length) return 0
  return Math.max(8, Math.min(40, (chartWidth.value / props.data.labels.length) * 0.6))
})

const barGap = computed(() => {
  if (!props.data?.labels?.length) return 0
  return (chartWidth.value - barWidth.value * props.data.labels.length) / (props.data.labels.length + 1)
})

function getY(y) {
  return padding.top + chartHeight.value - (y / maxValue.value) * chartHeight.value
}

function getX(i) {
  return padding.left + barGap.value + i * (barWidth.value + barGap.value)
}

function getLinePath(dataset) {
  if (!dataset.data.length) return ''
  const points = dataset.data.map((val, i) => {
    const x = padding.left + (i / Math.max(1, dataset.data.length - 1)) * chartWidth.value
    const y = getY(val)
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
  })
  return points.join(' ')
}

function getAreaPath(dataset) {
  if (!dataset.data.length) return ''
  const bottom = padding.top + chartHeight.value
  const points = dataset.data.map((val, i) => {
    const x = padding.left + (i / Math.max(1, dataset.data.length - 1)) * chartWidth.value
    const y = getY(val)
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
  })
  const lastX = padding.left + chartWidth.value
  const firstX = padding.left
  return `${points} L${lastX.toFixed(1)},${bottom} L${firstX.toFixed(1)},${bottom} Z`
}

const doughnutData = computed(() => {
  if (props.type !== 'doughnut') return null
  const total = props.data.datasets?.[0]?.data?.reduce((a, b) => a + b, 0) || 1
  let cumulative = 0
  return (props.data.datasets?.[0]?.data || []).map((val, i) => {
    const startAngle = (cumulative / total) * 360
    cumulative += val
    const endAngle = (cumulative / total) * 360
    return {
      value: val,
      percentage: ((val / total) * 100).toFixed(1),
      startAngle,
      endAngle,
      color: props.data.datasets[0]?.backgroundColor?.[i] || props.colors[i % props.colors.length],
    }
  })
})

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  if (endAngle - startAngle >= 360) {
    const mid = polarToCartesian(cx, cy, r, startAngle + 180)
    const end = polarToCartesian(cx, cy, r, startAngle + 1)
    return `M${cx},${cy - r} A${r},${r} 0 1 1 ${mid.x},${mid.y} A${r},${r} 0 1 1 ${end.x},${end.y}`
  }
  const start = polarToCartesian(cx, cy, r, startAngle)
  const end = polarToCartesian(cx, cy, r, endAngle)
  const largeArc = endAngle - startAngle > 180 ? 1 : 0
  return `M${start.x},${start.y} A${r},${r} 0 ${largeArc} 1 ${end.x},${end.y}`
}

// ── Resize Observer ──
let resizeObserver = null

function updateDimensions() {
  nextTick(() => {
    if (chartRef.value) {
      containerWidth.value = chartRef.value.clientWidth || 400
      containerHeight.value = parseInt(props.height) || 250
    }
  })
}

onMounted(() => {
  updateDimensions()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateDimensions)
    if (chartRef.value) resizeObserver.observe(chartRef.value)
  }
})

onUnmounted(() => {
  if (resizeObserver) resizeObserver.disconnect()
})

watch(() => props.data, updateDimensions, { deep: true })
</script>

<template>
  <div
    ref="chartRef"
    class="chart-container"
    :style="{ height, width }"
  >
    <!-- Loading State -->
    <div
      v-if="loading"
      class="chart-loading"
    >
      <div
        class="skeleton"
        :style="{ height: '100%', width: '100%', borderRadius: 'var(--radius-md)' }"
      />
    </div>

    <!-- Empty State -->
    <div
      v-else-if="isEmpty"
      class="chart-empty"
    >
      <div class="empty-state">
        <div class="empty-state-icon">📊</div>
        <div class="empty-state-title">Aucune donnée</div>
      </div>
    </div>

    <!-- SVG Chart -->
    <svg
      v-else
      class="chart-svg"
      :viewBox="`0 0 ${containerWidth} ${containerHeight}`"
      preserveAspectRatio="xMidYMid meet"
    >
      <!-- Grid lines -->
      <g class="chart-grid">
        <line
          v-for="(_, i) in yLabels"
          :key="'g' + i"
          :x1="padding.left"
          :y1="padding.top + (chartHeight / yLabels.length) * i"
          :x2="containerWidth - padding.right"
          :y2="padding.top + (chartHeight / yLabels.length) * i"
          stroke="rgba(255,255,255,0.04)"
          stroke-width="1"
        />
      </g>

      <!-- Y-axis labels -->
      <g class="chart-y-labels">
        <text
          v-for="(label, i) in yLabels"
          :key="'yl' + i"
          :x="padding.left - 8"
          :y="padding.top + (chartHeight / yLabels.length) * i + 4"
          text-anchor="end"
          fill="var(--text-muted)"
          font-size="11"
        >
          {{ label }}
        </text>
      </g>

      <!-- Bar Chart -->
      <template v-if="type === 'bar'">
        <g
          v-for="(ds, di) in data.datasets"
          :key="'ds' + di"
        >
          <rect
            v-for="(val, i) in ds.data"
            :key="'bar' + i"
            :x="getX(i) + di * (barWidth / data.datasets.length)"
            :y="getY(val)"
            :width="Math.max(4, barWidth / data.datasets.length - 2)"
            :height="chartHeight - (getY(val) - padding.top)"
            :fill="ds.backgroundColor?.[i] || colors[(di + i) % colors.length]"
            :rx="4"
            :ry="4"
            class="chart-bar"
          />
        </g>

        <!-- X-axis labels -->
        <text
          v-for="(label, i) in data.labels"
          :key="'xl' + i"
          :x="getX(i) + barWidth / 2"
          :y="containerHeight - 8"
          text-anchor="end"
          fill="var(--text-muted)"
          font-size="10"
          transform="rotate(-30, getX(i) + barWidth / 2, containerHeight - 8)"
        >
          {{ label }}
        </text>
      </template>

      <!-- Line Chart -->
      <template v-if="type === 'line' || type === 'area'">
        <g
          v-for="(ds, di) in data.datasets"
          :key="'line' + di"
        >
          <!-- Area fill -->
          <path
            v-if="type === 'area'"
            :d="getAreaPath(ds)"
            :fill="ds.backgroundColor?.[0] || colors[di % colors.length]"
            fill-opacity="0.1"
          />

          <!-- Line -->
          <path
            :d="getLinePath(ds)"
            :stroke="ds.borderColor || colors[di % colors.length]"
            stroke-width="2.5"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <!-- Dots -->
          <circle
            v-for="(val, i) in ds.data"
            :key="'dot' + i"
            :cx="padding.left + (i / Math.max(1, ds.data.length - 1)) * chartWidth"
            :cy="getY(val)"
            :r="3"
            :fill="ds.borderColor || colors[di % colors.length]"
            stroke="var(--bg-card)"
            stroke-width="2"
          />
        </g>

        <!-- X-axis labels -->
        <text
          v-for="(label, i) in data.labels"
          :key="'xl' + i"
          :x="padding.left + (i / Math.max(1, data.labels.length - 1)) * chartWidth"
          :y="containerHeight - 8"
          text-anchor="middle"
          fill="var(--text-muted)"
          font-size="10"
        >
          {{ label }}
        </text>
      </template>

      <!-- Doughnut Chart -->
      <template v-if="type === 'doughnut'">
        <g transform="translate(containerWidth / 2, containerHeight / 2)">
          <path
            v-for="(slice, i) in doughnutData"
            :key="'slice' + i"
            :d="describeArc(0, 0, Math.min(containerWidth, containerHeight) / 2 * 0.65, slice.startAngle, slice.endAngle)"
            :fill="slice.color"
            stroke="var(--bg-card)"
            stroke-width="3"
            class="chart-doughnut-segment"
          />
          <!-- Center text -->
          <text
            text-anchor="middle"
            :y="-8"
            fill="var(--text-primary)"
            font-size="24"
            font-weight="800"
          >
            {{ data.datasets?.[0]?.data?.reduce((a, b) => a + b, 0) || 0 }}
          </text>
          <text
            text-anchor="middle"
            :y="12"
            fill="var(--text-muted)"
            font-size="11"
          >
            Total
          </text>
        </g>

        <!-- Legend -->
        <g v-for="(label, i) in data.labels">
          <rect
            :x="padding.left"
            :y="containerHeight - 30 + i * 18"
            width="10"
            height="10"
            :rx="2"
            :fill="data.datasets?.[0]?.backgroundColor?.[i] || colors[i % colors.length]"
          />
          <text
            :x="padding.left + 16"
            :y="containerHeight - 21 + i * 18"
            fill="var(--text-secondary)"
            font-size="11"
          >
            {{ label }}: {{ doughnutData?.[i]?.value }}
          </text>
        </g>
      </template>
    </svg>
  </div>
</template>

<style scoped>
.chart-container {
  position: relative;
  overflow: hidden;
}

.chart-loading {
  height: 100%;
}

.chart-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.chart-svg {
  width: 100%;
  height: 100%;
}

.chart-bar {
  transition: opacity 0.2s ease;
  cursor: default;
}

.chart-bar:hover {
  opacity: 0.8;
}

.chart-doughnut-segment {
  transition: transform 0.2s ease;
  cursor: pointer;
}

.chart-doughnut-segment:hover {
  transform: scale(1.03);
  transform-origin: center;
}
</style>
