import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { initTheme } from '@mepos/theme'
import '@mepos/ui/design-system.css'
import './styles/index.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')

// Initialize theme system (auto-detects system preference)
initTheme()
