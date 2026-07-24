<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()
const email = ref('superadmin@mepos.com')
const password = ref('admin123')

async function handleLogin() {
  const success = await auth.login(email.value, password.value)
  if (success) {
    router.push('/')
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-brand">
        <span class="login-brand-dot">●</span>
        <span class="login-brand-text">mePOS</span>
        <span class="login-brand-badge">Backoffice</span>
      </div>
      <h1 class="login-title">Platform Administration</h1>
      <p class="login-subtitle">Sign in to manage your mePOS platform</p>
      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label class="form-label">Email</label>
          <input v-model="email" type="email" class="form-input" placeholder="superadmin@mepos.com" />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input v-model="password" type="password" class="form-input" placeholder="admin123" />
        </div>
        <p v-if="auth.error" class="form-error">{{ auth.error }}</p>
        <button type="submit" class="btn-primary" :disabled="auth.isLoading">
          {{ auth.isLoading ? 'Signing in...' : 'Sign in' }}
        </button>
      </form>
      <div class="login-hint">
        <p>Demo accounts:</p>
        <ul>
          <li><strong>superadmin@mepos.com</strong> / admin123</li>
          <li><strong>support@mepos.com</strong> / admin123</li>
          <li><strong>sales@mepos.com</strong> / admin123</li>
          <li><strong>readonly@mepos.com</strong> / admin123</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  display: flex; align-items: center; justify-content: center;
  min-height: 100vh; background: var(--bg-app); padding: 2rem;
}
.login-card {
  width: 100%; max-width: 400px;
  background: var(--bg-sidebar); border: 1px solid var(--border-color);
  border-radius: var(--radius-lg); padding: 2rem;
}
.login-brand { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1.5rem; justify-content: center; }
.login-brand-dot { font-size: 2rem; color: var(--indigo); }
.login-brand-text { font-size: 1.2rem; font-weight: 800; color: var(--text-primary); }
.login-brand-badge { font-size: 0.6rem; font-weight: 700; padding: 0.15rem 0.4rem; background: rgba(99,102,241,0.15); color: var(--indigo-light); border-radius: 3px; }
.login-title { font-size: 1.2rem; font-weight: 700; color: var(--text-primary); text-align: center; margin-bottom: 0.25rem; }
.login-subtitle { font-size: 0.8rem; color: var(--text-muted); text-align: center; margin-bottom: 1.5rem; }
.login-form { display: flex; flex-direction: column; gap: 1rem; }
.form-group { display: flex; flex-direction: column; gap: 0.35rem; }
.form-label { font-size: 0.75rem; font-weight: 600; color: var(--text-secondary); }
.form-input {
  padding: 0.6rem 0.75rem; border-radius: var(--radius-md);
  border: 1px solid var(--border-color); background: var(--bg-app);
  color: var(--text-primary); font-size: 0.85rem; outline: none; transition: border-color 0.15s;
}
.form-input:focus { border-color: var(--indigo); }
.form-error { font-size: 0.75rem; color: var(--coral); text-align: center; }
.btn-primary {
  padding: 0.65rem; border-radius: var(--radius-md); border: none;
  background: var(--indigo); color: white; font-size: 0.85rem; font-weight: 600;
  cursor: pointer; transition: opacity 0.15s;
}
.btn-primary:hover { opacity: 0.9; }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.login-hint { margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--border-color); }
.login-hint p { font-size: 0.7rem; color: var(--text-muted); margin-bottom: 0.5rem; }
.login-hint ul { list-style: none; padding: 0; margin: 0; }
.login-hint li { font-size: 0.7rem; color: var(--text-muted); padding: 0.15rem 0; }
</style>
