<template>
  <div class="meps-date-range-picker" style="display: inline-flex; gap: 0.5rem; align-items: center;">
    <input
      type="date"
      :value="start"
      @input="$emit('update:start', $event.target.value); $emit('change', { start: $event.target.value, end })"
      class="meps-input"
    />
    <span>→</span>
    <input
      type="date"
      :value="end"
      @input="$emit('update:end', $event.target.value); $emit('change', { start, end: $event.target.value })"
      class="meps-input"
    />
  </div>
</template>

<script setup>
defineProps({
  start: { type: String, default: '' },
  end: { type: String, default: '' }
})
defineEmits(['update:start', 'update:end', 'change'])
</script>

