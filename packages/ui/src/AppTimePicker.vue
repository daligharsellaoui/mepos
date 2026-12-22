<template>
  <input
    type="time"
    :value="modelValue"
    @input="$emit('update:modelValue', $event.target.value)"
    class="meps-input"
  />
</template>

<script setup>
defineProps({
  modelValue: { type: String, default: '' }
})
defineEmits(['update:modelValue'])
</script>

