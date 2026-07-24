<script setup>
import MepsInput from './Input.vue'
import MepsSelect from './Select.vue'

defineProps({
  searchable: { type: Boolean, default: false },
  searchPlaceholder: { type: String, default: 'Rechercher...' },
  searchValue: { type: String, default: '' },
  filterOptions: { type: Array, default: () => [] },
  filterValue: { type: String, default: '' },
  filterLabel: { type: String, default: 'Filtrer' },
})

const emit = defineEmits(['update:searchValue', 'update:filterValue'])
</script>

<template>
  <div style="display: flex; gap: 1rem; margin-bottom: 1.5rem; flex-wrap: wrap; align-items: center;">
    <div
      v-if="searchable"
      style="flex: 1; min-width: 200px;"
    >
      <MepsInput
        :model-value="searchValue"
        :placeholder="searchPlaceholder"
        @update:model-value="emit('update:searchValue', $event)"
      />
    </div>
    <div
      v-if="filterOptions.length > 0"
      style="width: auto; min-width: 140px;"
    >
      <MepsSelect
        :model-value="filterValue"
        :options="filterOptions"
        :placeholder="filterLabel"
        @update:model-value="emit('update:filterValue', $event)"
      />
    </div>
    <div style="display: flex; gap: 0.5rem; flex-shrink: 0;">
      <slot name="actions" />
    </div>
  </div>
</template>
