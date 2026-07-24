<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { MepsFormGroup as FormGroup, MepsInput as Input } from '@mepos/ui'

const router = useRouter()
const auth = useAuthStore()

const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function handleLogin() {
  if (!username.value || !password.value) {
    error.value = 'Veuillez saisir vos identifiants'
    return
  }
  loading.value = true
  error.value = ''
  const ok = await auth.login(username.value, password.value)
  loading.value = false
  if (ok) {
    router.push('/')
  } else {
    error.value = auth.error || 'Identifiants incorrects'
  }
}
</script>

<template>
  <div class="pos-login-wrapper">
    <div class="pos-login-card">
      <div class="pos-login-header">
        <div class="pos-login-icon">●</div>
        <h1 class="pos-login-title">mePOS</h1>
        <p class="pos-login-subtitle">Caisse — Point de Vente</p>
      </div>

      <form class="pos-login-form" @submit.prevent="handleLogin">
        <FormGroup label="Identifiant">
          <Input v-model="username" type="text" placeholder="Nom d'utilisateur" autocomplete="username" autofocus />
        </FormGroup>

        <FormGroup label="Mot de passe">
          <Input v-model="password" type="password" placeholder="••••••••" autocomplete="current-password" />
        </FormGroup>

        <div v-if="error" class="pos-login-error">{{ error }}</div>

        <button
          type="submit"
          class="touch-btn"
          style="width: 100%; margin-top: 0.5rem;"
          :disabled="loading"
        >
          <span v-if="loading" class="spinner" style="width: 18px; height: 18px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%; display: inline-block;" />
          <span v-else>Se connecter</span>
        </button>
      </form>

      <div class="pos-login-demo">
        <div class="pos-login-demo-title">Burger House — Comptes de démonstration</div>
        <div class="pos-login-demo-grid">
          <div class="pos-login-demo-item">
            <span class="pos-login-demo-role">Admin</span>
            <span class="pos-login-demo-creds">ahmed / admin123</span>
          </div>
          <div class="pos-login-demo-item">
            <span class="pos-login-demo-role">Manager</span>
            <span class="pos-login-demo-creds">sami / manager123</span>
          </div>
          <div class="pos-login-demo-item">
            <span class="pos-login-demo-role">Cuisinier</span>
            <span class="pos-login-demo-creds">youssef / cook123</span>
          </div>
        </div>
      </div>

      <div class="pos-login-footer">
        <span class="pos-login-version">v1.0.0</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pos-login-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100dvh;
  width: 100vw;
  background: #06090e;
  padding: 1rem;
}

.pos-login-card {
  width: 100%;
  max-width: 400px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 2rem;
  box-shadow: var(--shadow-flat);
}

.pos-login-header {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.pos-login-icon {
  font-size: 2.5rem;
  color: var(--indigo);
  line-height: 1;
}

.pos-login-title {
  font-size: 2rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--text-primary);
  margin: 0;
}

.pos-login-subtitle {
  color: var(--text-secondary);
  font-size: 0.85rem;
  font-weight: 500;
}

.pos-login-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.pos-login-error {
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.2);
  color: var(--coral);
  padding: 0.75rem 1rem;
  border-radius: var(--radius-md);
  font-size: 0.85rem;
  font-weight: 500;
  text-align: center;
}

.pos-login-demo {
  background: rgba(99, 102, 241, 0.06);
  border: 1px solid rgba(99, 102, 241, 0.12);
  border-radius: var(--radius-md);
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.pos-login-demo-title {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--indigo);
  text-align: center;
}

.pos-login-demo-grid {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.pos-login-demo-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.3rem 0.5rem;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.03);
}

.pos-login-demo-role {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-primary);
}

.pos-login-demo-creds {
  font-size: 0.75rem;
  font-family: var(--font-mono, 'SF Mono', 'Fira Code', monospace);
  color: var(--text-muted);
  letter-spacing: -0.01em;
}

.pos-login-footer {
  text-align: center;
}

.pos-login-version {
  font-size: 0.7rem;
  color: var(--text-muted);
  font-weight: 500;
}
</style>
