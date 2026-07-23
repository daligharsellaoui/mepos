<script setup>
import { MepsErrorBoundary } from '@mepos/ui'
import { RouterView } from 'vue-router'
</script>

<template>
  <MepsErrorBoundary>
    <RouterView />
  </MepsErrorBoundary>
</template>
