<template>
  <PageContainer
    title="⚙️ Paramètres du Restaurant"
    subtitle="Configurez les paramètres généraux de votre établissement."
  >
    <template #actions>
      <button class="touch-btn" @click="saveAll" :disabled="isSaving" style="min-height: 40px;">
        {{ isSaving ? 'Enregistrement...' : 'Enregistrer' }}
      </button>
    </template>

    <div v-if="isLoading" style="text-align: center; padding: 3rem; color: var(--text-secondary);">
      <div class="spinner" style="margin: 0 auto 1rem;" />
      <p>Chargement des paramètres...</p>
    </div>

    <div v-else style="display: grid; grid-template-columns: 1fr; gap: 1.25rem;">
      <div
        v-if="saveMsg === 'success'"
        class="alert-banner"
        style="background: rgba(16,185,129,0.1); border-color: rgba(16,185,129,0.2); color: var(--emerald);"
        @click="saveMsg = ''"
      >
        <span>Paramètres enregistrés avec succès !</span>
      </div>
      <div
        v-if="saveMsg === 'error'"
        class="alert-banner alert-banner-danger"
        @click="saveMsg = ''"
      >
        <span>Erreur lors de l'enregistrement.</span>
      </div>
      <!-- Restaurant Info -->
      <div class="glass-panel" style="padding: 1.5rem;">
        <h2 style="font-size: 1rem; font-weight: 700; margin: 0 0 1rem; color: var(--text-primary);">🏪 Informations du Restaurant</h2>
        <FormGroup label="Nom du restaurant">
          <Input v-model="settings.restaurant.name" type="text" />
        </FormGroup>
        <div class="tenant-settings-row" style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
          <FormGroup label="Devise">
            <Select v-model="settings.restaurant.currency" :options="[
              { value: 'EUR', label: 'EUR (€)' },
              { value: 'TND', label: 'TND (د.ت)' },
              { value: 'USD', label: 'USD ($)' },
              { value: 'GBP', label: 'GBP (£)' },
              { value: 'MAD', label: 'MAD (د.م.)' },
            ]" />
          </FormGroup>
          <FormGroup label="Fuseau horaire">
            <Select v-model="settings.restaurant.timezone" :options="[
              { value: 'Europe/Paris', label: 'Europe/Paris' },
              { value: 'Africa/Tunis', label: 'Africa/Tunis' },
              { value: 'Africa/Casablanca', label: 'Africa/Casablanca' },
              { value: 'UTC', label: 'UTC' },
            ]" />
          </FormGroup>
        </div>
        <FormGroup label="Langue">
          <Select v-model="settings.restaurant.language" :options="[
            { value: 'fr', label: 'Français' },
            { value: 'en', label: 'English' },
            { value: 'ar', label: 'العربية' },
          ]" />
        </FormGroup>
      </div>

      <!-- Notification Settings -->
      <div class="glass-panel" style="padding: 1.5rem;">
        <h2 style="font-size: 1rem; font-weight: 700; margin: 0 0 1rem; color: var(--text-primary);">🔔 Notifications</h2>
        <div style="display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 0.75rem;">
          <Checkbox v-model="notifications.lowStockAlerts" label="Alertes de stock bas" />
          <Checkbox v-model="notifications.lossAlerts" label="Alertes de pertes" />
          <Checkbox v-model="notifications.transferUpdates" label="Mises à jour des transferts" />
        </div>
        <FormGroup label="Seuil d'alerte stock (défaut)">
          <Input v-model.number="notifications.defaultAlertThreshold" type="number" min="0" />
        </FormGroup>
      </div>

      <!-- Inventory Settings -->
      <div class="glass-panel" style="padding: 1.5rem;">
        <h2 style="font-size: 1rem; font-weight: 700; margin: 0 0 1rem; color: var(--text-primary);">📦 Inventaire</h2>
        <div style="display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 0.75rem;">
          <Checkbox v-model="inventory.enableLosses" label="Activer le suivi des pertes" />
          <Checkbox v-model="inventory.enableTransfers" label="Activer les transferts de stock" />
          <Checkbox v-model="inventory.enableForecasting" label="Activer les prévisions" />
        </div>
      </div>

      <!-- Sync Settings -->
      <div class="glass-panel" style="padding: 1.5rem;">
        <h2 style="font-size: 1rem; font-weight: 700; margin: 0 0 1rem; color: var(--text-primary);">🔄 Synchronisation</h2>
        <FormGroup label="Intervalle de synchronisation (secondes)">
          <Input v-model.number="sync.pollingInterval" type="number" min="5" max="300" />
        </FormGroup>
        <FormGroup label="Taille maximale des lots">
          <Input v-model.number="sync.maxBatchSize" type="number" min="1" max="500" />
        </FormGroup>
        <FormGroup label="Tentatives maximales">
          <Input v-model.number="sync.maxRetries" type="number" min="1" max="20" />
        </FormGroup>
      </div>
    </div>
  </PageContainer>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue'
import { api } from '../api'
import { MepsPageContainer as PageContainer, MepsFormGroup as FormGroup, MepsInput as Input, MepsSelect as Select, MepsCheckbox as Checkbox } from '@mepos/ui'

const isLoading = ref(true)
const isSaving = ref(false)
const saveMsg = ref('')

const settings = reactive({
  restaurant: {
    name: '',
    currency: 'EUR',
    timezone: 'Europe/Paris',
    language: 'fr',
  }
})

const notifications = reactive({
  lowStockAlerts: true,
  lossAlerts: true,
  transferUpdates: true,
  defaultAlertThreshold: 10,
})

const inventory = reactive({
  enableLosses: true,
  enableTransfers: true,
  enableForecasting: true,
})

const sync = reactive({
  pollingInterval: 12,
  maxBatchSize: 50,
  maxRetries: 5,
})

onMounted(async () => {
  try {
    const { data: res } = await api.getSettings()
    if (res.status === 'success') {
      if (res.data.restaurant) {
        Object.assign(settings.restaurant, res.data.restaurant)
      }
      if (res.data.notification) {
        Object.assign(notifications, res.data.notification)
      }
      if (res.data.inventory) {
        Object.assign(inventory, res.data.inventory)
      }
      if (res.data.sync) {
        Object.assign(sync, res.data.sync)
      }
    }
  } catch (err) {
    console.error('Failed to load settings:', err)
  } finally {
    isLoading.value = false
  }
})

async function saveAll() {
  isSaving.value = true
  try {
    await api.updateSettings('restaurant', settings.restaurant)
    await api.updateSettings('notification', notifications)
    await api.updateSettings('inventory', inventory)
    await api.updateSettings('sync', sync)
    saveMsg.value = 'success'
  } catch (err) {
    console.error('Failed to save settings:', err)
    saveMsg.value = 'error'
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
@media (max-width: 600px) {
  .tenant-settings-row {
    grid-template-columns: 1fr !important;
  }
  .view-title-section .touch-btn {
    width: 100%;
  }
}
</style>
