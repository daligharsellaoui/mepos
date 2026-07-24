<script setup>
import { onMounted, onUnmounted, watch } from 'vue'
import { useAuthStore } from './stores/auth'
import { useAppStore } from './stores/app'
import { useNotificationStore } from './stores/notifications'
import { MepsErrorBoundary } from '@mepos/ui'
import ToastProvider from './components/notifications/ToastProvider.vue'

const auth = useAuthStore()
const app = useAppStore()
const notifStore = useNotificationStore()

let fallbackInterval = null

function startRealtime(user) {
  if (!user) return
  app.setupNetworkListeners()
  app.fetchData(user)
  app.connectDataStream(user)
  if (!fallbackInterval) {
    fallbackInterval = window.setInterval(() => app.fetchData(user), 300000)
  }
}

function stopRealtime() {
  app.disconnectDataStream()
  if (fallbackInterval) {
    clearInterval(fallbackInterval)
    fallbackInterval = null
  }
}

onMounted(() => {
  auth.init()
  if (auth.isLoggedIn) startRealtime(auth.user)
})

onUnmounted(() => stopRealtime())

watch(() => auth.isLoggedIn, (loggedIn) => {
  if (!loggedIn) stopRealtime()
  else startRealtime(auth.user)
})
</script>

<template>
  <MepsErrorBoundary>
    <ToastProvider>
      <router-view />
    </ToastProvider>
  </MepsErrorBoundary>
</template>
