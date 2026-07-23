<script setup>
defineProps({
  items: { type: Array, required: true }, // [{ id, title, description?, time?, icon?, color?, active? }]
  layout: { type: String, default: 'vertical' }, // vertical, horizontal
  lineColor: { type: String, default: 'var(--border-color)' },
})
</script>

<template>
  <div
    class="timeline"
    :class="`timeline-${layout}`"
  >
    <div
      v-for="(item, i) in items"
      :key="item.id || i"
      class="timeline-item"
      :class="{ 'timeline-active': item.active }"
    >
      <div class="timeline-marker">
        <div
          class="timeline-dot"
          :style="{ backgroundColor: item.color || 'var(--indigo)' }"
        >
          <span
            v-if="item.icon"
            class="timeline-dot-icon"
            v-html="item.icon"
          />
        </div>
        <div
          v-if="i < items.length - 1"
          class="timeline-line"
          :style="{ backgroundColor: lineColor }"
        />
      </div>
      <div class="timeline-content">
        <div class="timeline-header">
          <span class="timeline-title">{{ item.title }}</span>
          <span
            v-if="item.time"
            class="timeline-time"
          >{{ item.time }}</span>
        </div>
        <p
          v-if="item.description"
          class="timeline-desc"
        >
          {{ item.description }}
        </p>
        <slot
          :name="`item-${item.id || i}`"
          :item="item"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.timeline {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.timeline-item {
  display: flex;
  gap: 1rem;
  position: relative;
}

.timeline-marker {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  width: 28px;
}

.timeline-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--bg-card);
  box-shadow: 0 0 0 2px var(--bg-app);
  z-index: 1;
  transition: all 0.2s ease;
}

.timeline-dot-icon {
  color: white;
  font-size: 0.55rem;
  line-height: 1;
}

.timeline-line {
  width: 2px;
  flex: 1;
  min-height: 24px;
}

.timeline-content {
  flex: 1;
  padding-bottom: 1.5rem;
  min-width: 0;
}

.timeline-header {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  margin-bottom: 0.25rem;
}

.timeline-title {
  font-weight: 600;
  color: var(--text-primary);
  font-size: 0.875rem;
}

.timeline-time {
  font-size: 0.75rem;
  color: var(--text-muted);
  white-space: nowrap;
}

.timeline-desc {
  font-size: 0.8rem;
  color: var(--text-secondary);
  line-height: 1.5;
}

.timeline-active .timeline-dot {
  box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.2);
  transform: scale(1.15);
}

/* Horizontal layout */
.timeline-horizontal {
  flex-direction: row;
  overflow-x: auto;
  padding: 0.5rem 0;
}

.timeline-horizontal .timeline-item {
  flex-direction: column;
  align-items: center;
  min-width: 120px;
  flex-shrink: 0;
}

.timeline-horizontal .timeline-marker {
  width: auto;
  flex-direction: row;
}

.timeline-horizontal .timeline-line {
  width: 100%;
  height: 2px;
  min-height: auto;
}

.timeline-horizontal .timeline-content {
  padding-bottom: 0;
  text-align: center;
}

.timeline-horizontal .timeline-header {
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
}

@media (max-width: 600px) {
  .timeline-content {
    padding-bottom: 1rem;
  }
  .timeline-dot {
    width: 12px;
    height: 12px;
  }
}
</style>
