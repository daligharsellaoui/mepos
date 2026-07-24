<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { MepsFormGroup as FormGroup, MepsInput as Input, MepsSelect as Select } from '@mepos/ui'

const auth = useAuthStore()

const restaurant = ref({
  name: 'Le Petit Bistrot',
  address: '15 Avenue Habib Bourguiba',
  city: 'Tunis',
  phone: '+216 71 123 456',
  email: 'contact@petitbistrot.tn',
  currency: 'TND',
  taxRate: 19,
  serviceCharge: 10,
})

const posSettings = ref({
  defaultPrinter: 'EPSON-TM-T20',
  autoPrint: true,
  kitchenPrinter: 'EPSON-KITCHEN',
  receiptFooter: 'Merci de votre visite ! À bientôt.',
  language: 'fr',
  tableService: true,
  defaultOrderType: 'dine-in',
  vatNumber: '1234567/A/M/000',
})

const paymentSettings = ref({
  cashEnabled: true,
  cardEnabled: true,
  mobileEnabled: true,
  tipsEnabled: true,
  splitBillEnabled: true,
  defaultPaymentMethod: 'cash',
})

const notifications = ref({
  newOrderSound: true,
  kitchenAlert: true,
  paymentAlert: true,
  lowStockAlert: false,
})

const saved = ref(false)

function saveSettings() {
  saved.value = true
  setTimeout(() => { saved.value = false }, 2500)
}
</script>

<template>
  <div>
    <div class="view-title-section">
      <h1 class="view-title">Paramètres</h1>
      <button class="touch-btn" @click="saveSettings">
        <span v-if="saved">✓ Enregistré</span>
        <span v-else>Enregistrer</span>
      </button>
    </div>

    <div class="settings-grid">
      <!-- Restaurant Info -->
      <div class="glass-panel settings-card">
        <h3 class="settings-section-title">Restaurant</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
          <FormGroup label="Nom">
            <Input v-model="restaurant.name" />
          </FormGroup>
          <FormGroup label="TVA (%)">
            <Input v-model.number="restaurant.taxRate" type="number" />
          </FormGroup>
          <FormGroup label="Adresse" style="grid-column: 1 / -1;">
            <Input v-model="restaurant.address" />
          </FormGroup>
          <FormGroup label="Ville">
            <Input v-model="restaurant.city" />
          </FormGroup>
          <FormGroup label="Téléphone">
            <Input v-model="restaurant.phone" />
          </FormGroup>
          <FormGroup label="Email" style="grid-column: 1 / -1;">
            <Input v-model="restaurant.email" type="email" />
          </FormGroup>
          <FormGroup label="Matricule fiscal">
            <Input v-model="posSettings.vatNumber" />
          </FormGroup>
          <FormGroup label="Service (%)">
            <Input v-model.number="restaurant.serviceCharge" type="number" />
          </FormGroup>
        </div>
      </div>

      <!-- POS Settings -->
      <div class="glass-panel settings-card">
        <h3 class="settings-section-title">Point de Vente</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
          <FormGroup label="Langue">
            <Select v-model="posSettings.language" :options="[
              { value: 'fr', label: 'Français' },
              { value: 'en', label: 'English' },
              { value: 'ar', label: 'العربية' },
            ]" />
          </FormGroup>
          <FormGroup label="Type de commande">
            <Select v-model="posSettings.defaultOrderType" :options="[
              { value: 'dine-in', label: 'Sur place' },
              { value: 'takeaway', label: 'À emporter' },
              { value: 'delivery', label: 'Livraison' },
            ]" />
          </FormGroup>
          <FormGroup label="Imprimante reçus" style="grid-column: 1 / -1;">
            <Select v-model="posSettings.defaultPrinter" :options="[
              { value: 'EPSON-TM-T20', label: 'EPSON TM-T20' },
              { value: 'EPSON-TM-T88', label: 'EPSON TM-T88' },
              { value: 'STAR-SP700', label: 'STAR SP700' },
            ]" />
          </FormGroup>
          <FormGroup label="Imprimante cuisine" style="grid-column: 1 / -1;">
            <Select v-model="posSettings.kitchenPrinter" :options="[
              { value: 'EPSON-KITCHEN', label: 'EPSON Cuisine' },
              { value: 'STAR-KITCHEN', label: 'STAR Cuisine' },
              { value: 'none', label: 'Aucune' },
            ]" />
          </FormGroup>
          <FormGroup label="Pied de ticket" style="grid-column: 1 / -1;">
            <Input v-model="posSettings.receiptFooter" type="textarea" rows="2" />
          </FormGroup>
        </div>
        <div class="settings-toggles">
          <label class="settings-toggle">
            <span>Impression automatique</span>
            <input v-model="posSettings.autoPrint" type="checkbox" />
            <span class="toggle-track"></span>
          </label>
          <label class="settings-toggle">
            <span>Service à table</span>
            <input v-model="posSettings.tableService" type="checkbox" />
            <span class="toggle-track"></span>
          </label>
        </div>
      </div>

      <!-- Payment Settings -->
      <div class="glass-panel settings-card">
        <h3 class="settings-section-title">Paiements</h3>
        <div class="settings-toggles">
          <label class="settings-toggle">
            <span>💵 Espèces</span>
            <input v-model="paymentSettings.cashEnabled" type="checkbox" />
            <span class="toggle-track"></span>
          </label>
          <label class="settings-toggle">
            <span>💳 Carte bancaire</span>
            <input v-model="paymentSettings.cardEnabled" type="checkbox" />
            <span class="toggle-track"></span>
          </label>
          <label class="settings-toggle">
            <span>📱 Paiement mobile</span>
            <input v-model="paymentSettings.mobileEnabled" type="checkbox" />
            <span class="toggle-track"></span>
          </label>
          <label class="settings-toggle">
            <span>✂️ Partager l'addition</span>
            <input v-model="paymentSettings.splitBillEnabled" type="checkbox" />
            <span class="toggle-track"></span>
          </label>
          <label class="settings-toggle">
            <span>💝 Pourboires</span>
            <input v-model="paymentSettings.tipsEnabled" type="checkbox" />
            <span class="toggle-track"></span>
          </label>
        </div>
      </div>

      <!-- Notifications -->
      <div class="glass-panel settings-card">
        <h3 class="settings-section-title">Notifications</h3>
        <div class="settings-toggles">
          <label class="settings-toggle">
            <span>Son nouvelle commande</span>
            <input v-model="notifications.newOrderSound" type="checkbox" />
            <span class="toggle-track"></span>
          </label>
          <label class="settings-toggle">
            <span>Alerte cuisine</span>
            <input v-model="notifications.kitchenAlert" type="checkbox" />
            <span class="toggle-track"></span>
          </label>
          <label class="settings-toggle">
            <span>Alerte paiement</span>
            <input v-model="notifications.paymentAlert" type="checkbox" />
            <span class="toggle-track"></span>
          </label>
          <label class="settings-toggle">
            <span>Alerte stock faible</span>
            <input v-model="notifications.lowStockAlert" type="checkbox" />
            <span class="toggle-track"></span>
          </label>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
  gap: 1.5rem;
}

.settings-card {
  padding: 1.5rem;
}

.settings-section-title {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 1.25rem;
}

.settings-toggles {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 1rem;
}

.settings-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.7rem 0;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border-light);
  gap: 1rem;
}

.settings-toggle:last-child {
  border-bottom: none;
}

.settings-toggle input[type="checkbox"] {
  display: none;
}

.toggle-track {
  width: 44px;
  height: 24px;
  background: rgba(255,255,255,0.08);
  border-radius: 12px;
  position: relative;
  transition: background 0.2s;
  flex-shrink: 0;
}

.toggle-track::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--text-muted);
  transition: all 0.2s;
}

.settings-toggle input:checked + .toggle-track {
  background: rgba(99, 102, 241, 0.3);
}

.settings-toggle input:checked + .toggle-track::after {
  left: 23px;
  background: var(--indigo-light);
}

@media (max-width: 600px) {
  .settings-grid {
    grid-template-columns: 1fr;
  }
}
</style>
