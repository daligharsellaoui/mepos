<script setup>
import { computed } from 'vue'
import { MepsIcon } from '@mepos/ui'

const props = defineProps({
  notification: { type: Object, required: true },
})

const emit = defineEmits(['read', 'archive', 'delete', 'navigate'])

// Use user_read (per-user) if available, fall back to legacy read field
const isUnread = computed(() => {
  if (props.notification.user_read !== undefined) return !props.notification.user_read
  return !props.notification.read
})

const priorityLabels = { critical: 'Critique', high: 'Haute', medium: 'Moyenne', low: 'Basse' }
const priorityColors = { critical: '#dc2626', high: '#f59e0b', medium: '#3b82f6', low: '#64748b' }

// Map notification icon names (Feather-style) to @mepos/icons names
const iconMap = {
  'check-circle': 'checkCircle',
  'x-circle': 'xCircle',
  'alert-triangle': 'alertTriangle',
  info: 'info',
  'alert-octagon': 'alertOctagon',
  package: 'package',
  'arrow-left-right': 'arrowLeftRight',
  'trash-2': 'trash',
  'refresh-cw': 'refreshCw',
  user: 'user',
  shield: 'shield',
  check: 'check',
  bell: 'notifications',
  settings: 'settings',
  sliders: 'sliders',
  'shopping-cart': 'cart',
  'book-open': 'book',
}

const notificationIcon = computed(() => iconMap[props.notification.icon] || 'notifications')

function formatRelative(dateStr) {
  if (!dateStr) return ''
  const now = new Date()
  const date = new Date(dateStr)
  const diffMs = now.getTime() - date.getTime()
  const diffSec = Math.floor(diffMs / 1000)

  if (diffSec < 60) return 'À l\'instant'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `Il y a ${diffMin} min`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `Il y a ${diffHour}h`
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay < 7) return `Il y a ${diffDay}j`
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

function handleClick() {
  if (isUnread.value) {
    emit('read', props.notification.id)
  }
  if (props.notification.action_url) {
    emit('navigate', props.notification.action_url)
  }
}
</script>

<template>
  <div
    class="notification-card"
    :class="{ 'unread': isUnread }"
    role="button"
    tabindex="0"
    :aria-label="notification.title"
    @click="handleClick"
    @keydown.enter="handleClick"
  >
    <div class="card-indicator" v-if="isUnread" />
    <div
      class="card-icon"
      :style="{ background: `${notification.color}15`, color: notification.color }"
    >
      <MepsIcon :name="notificationIcon" :size="16" />
    </div>
    <div class="card-body">
      <div class="card-header-row">
        <span class="card-title">{{ notification.title }}</span>
      </div>
      <div v-if="notification.message" class="card-message">{{ notification.message }}</div>
      <div class="card-meta">
        <span
          class="priority-badge"
          :style="{ background: `${priorityColors[notification.priority]}15`, color: priorityColors[notification.priority], border: `1px solid ${priorityColors[notification.priority]}25` }"
        >
          {{ priorityLabels[notification.priority] || notification.priority }}
        </span>
        <span
          v-if="notification.category"
          class="category-label"
        >
          {{ notification.category }}
        </span>
      </div>
    </div>
    <div class="card-actions" @click.stop>
      <span class="card-time">{{ formatRelative(notification.created_at) }}</span>
      <div class="card-action-row">
        <button
          v-if="isUnread"
          class="card-action-btn"
          title="Marquer comme lu"
          aria-label="Marquer comme lu"
          @click="emit('read', notification.id)"
        >
          <MepsIcon name="check" :size="14" />
        </button>
        <button
          class="card-action-btn"
          title="Archiver"
          aria-label="Archiver"
          @click="emit('archive', notification.id)"
        >
          <MepsIcon name="archive" :size="14" />
        </button>
        <button
          class="card-action-btn danger"
          title="Supprimer"
          aria-label="Supprimer"
          @click="emit('delete', notification.id)"
        >
          <MepsIcon name="trash" :size="14" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.notification-card {
  display: flex;
  gap: 0.75rem;
  padding: 0.85rem 1rem;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  border: 1px solid transparent;
}
.notification-card:hover {
  background: rgba(255, 255, 255, 0.02);
  border-color: var(--border-color);
}
.notification-card.unread {
  background: rgba(99, 102, 241, 0.03);
}
.notification-card:focus-visible {
  outline: 2px solid var(--indigo);
  outline-offset: -2px;
}
.card-indicator {
  position: absolute;
  left: 0.25rem;
  top: 50%;
  transform: translateY(-50%);
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--indigo);
}
.card-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  flex-shrink: 0;
  margin-top: 0.1rem;
}
.card-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}
.card-header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.5rem;
}
.card-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.3;
}
.notification-card.unread .card-title {
  font-weight: 700;
}
.card-message {
  font-size: 0.78rem;
  color: var(--text-secondary);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.card-meta {
  display: flex;
  gap: 0.4rem;
  margin-top: 0.25rem;
  flex-wrap: wrap;
}
.priority-badge {
  font-size: 0.6rem;
  font-weight: 700;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.category-label {
  font-size: 0.6rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.03em;
  padding: 0.1rem 0.4rem;
}
.card-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  flex-shrink: 0;
}
.card-time {
  font-size: 0.65rem;
  color: var(--text-muted);
  white-space: nowrap;
  line-height: 1;
}
.card-action-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.15rem;
}
.card-action-btn {
  background: transparent;
  border: none;
  color: var(--text-muted);
  width: 26px;
  height: 26px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s;
}
.card-action-btn:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.05);
}
.card-action-btn.danger:hover {
  color: var(--coral);
  background: rgba(239, 68, 68, 0.1);
}
</style>
