<script setup>
import { ref, watch } from 'vue'
import { MepsModal as Modal, MepsFormGroup as FormGroup, MepsInput as Input, MepsSelect as Select, MepsCheckbox as Checkbox } from '@mepos/ui'
import { useSupplierStore } from '../../stores/suppliers'

const props = defineProps({
  isOpen: Boolean,
  supplier: { type: Object, default: null },
})
const emit = defineEmits(['close', 'saved'])

const store = useSupplierStore()

const form = ref({
  name: '',
  company_name: '',
  reference: '',
  tax_number: '',
  registration_number: '',
  contact_person: '',
  email: '',
  phone: '',
  mobile: '',
  website: '',
  address: '',
  city: '',
  postal_code: '',
  country: 'Tunisie',
  payment_terms: '',
  payment_method: '',
  currency: 'TND',
  delivery_delay: 0,
  minimum_order_amount: 0,
  notes: '',
  preferred: false,
  rating: 0,
})

const currencyOptions = [
  { value: 'TND', label: 'TND' },
  { value: 'EUR', label: 'EUR' },
  { value: 'USD', label: 'USD' },
]

const ratingOptions = [
  { value: 0, label: '—' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5' },
]

const saving = ref(false)
const formError = ref(null)

watch(() => props.isOpen, (val) => {
  if (val) {
    if (props.supplier) {
      form.value = { ...props.supplier }
    } else {
      form.value = {
        name: '', company_name: '', reference: '', tax_number: '', registration_number: '',
        contact_person: '', email: '', phone: '', mobile: '', website: '', address: '',
        city: '', postal_code: '', country: 'Tunisie', payment_terms: '', payment_method: '',
        currency: 'TND', delivery_delay: 0, minimum_order_amount: 0, notes: '',
        preferred: false, rating: 0,
      }
    }
    formError.value = null
  }
})

async function submit() {
  formError.value = null
  if (!form.value.name.trim()) {
    formError.value = 'Le nom du fournisseur est requis.'
    return
  }
  if (form.value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email)) {
    formError.value = "L'email n'est pas valide."
    return
  }
  saving.value = true
  try {
    if (props.supplier) {
      await store.updateSupplier(props.supplier.id, form.value)
    } else {
      await store.createSupplier(form.value)
    }
    emit('saved')
  } catch (err) {
    formError.value = err.message || "Erreur lors de l'enregistrement."
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Modal
    :is-open="isOpen"
    :title="supplier ? 'Modifier le fournisseur' : 'Nouveau fournisseur'"
    max-width="640px"
    @close="$emit('close')"
  >
    <div class="supplier-form-grid">
      <h3 style="grid-column: 1 / -1; font-size: 0.85rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin: 0.5rem 0;">Informations société</h3>
      <FormGroup label="Nom" required>
        <Input v-model="form.name" placeholder="Nom du fournisseur" />
      </FormGroup>
      <FormGroup label="Société">
        <Input v-model="form.company_name" placeholder="Raison sociale" />
      </FormGroup>
      <FormGroup label="Référence">
        <Input v-model="form.reference" placeholder="Réf. interne" />
      </FormGroup>
      <FormGroup label="Matricule fiscal">
        <Input v-model="form.tax_number" placeholder="Matricule fiscal" />
      </FormGroup>
      <FormGroup label="Registre de commerce">
        <Input v-model="form.registration_number" placeholder="Registre de commerce" />
      </FormGroup>
      <FormGroup label="Site web">
        <Input v-model="form.website" placeholder="https://" />
      </FormGroup>

      <h3 style="grid-column: 1 / -1; font-size: 0.85rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin: 0.5rem 0;">Contact</h3>
      <FormGroup label="Personne contact">
        <Input v-model="form.contact_person" placeholder="Nom du contact" />
      </FormGroup>
      <FormGroup label="Email">
        <Input v-model="form.email" type="email" placeholder="contact@example.com" />
      </FormGroup>
      <FormGroup label="Téléphone">
        <Input v-model="form.phone" placeholder="+216 XX XXX XXX" />
      </FormGroup>
      <FormGroup label="Mobile">
        <Input v-model="form.mobile" placeholder="+216 XX XXX XXX" />
      </FormGroup>

      <h3 style="grid-column: 1 / -1; font-size: 0.85rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin: 0.5rem 0;">Adresse</h3>
      <FormGroup label="Adresse">
        <Input v-model="form.address" type="textarea" placeholder="Adresse complète" />
      </FormGroup>
      <FormGroup label="Ville">
        <Input v-model="form.city" placeholder="Ville" />
      </FormGroup>
      <FormGroup label="Code postal">
        <Input v-model="form.postal_code" placeholder="Code postal" />
      </FormGroup>
      <FormGroup label="Pays">
        <Input v-model="form.country" placeholder="Pays" />
      </FormGroup>

      <h3 style="grid-column: 1 / -1; font-size: 0.85rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin: 0.5rem 0;">Paiement</h3>
      <FormGroup label="Conditions de paiement">
        <Input v-model="form.payment_terms" placeholder="30 jours" />
      </FormGroup>
      <FormGroup label="Méthode de paiement">
        <Input v-model="form.payment_method" placeholder="Virement, chèque..." />
      </FormGroup>
      <FormGroup label="Devise">
        <Select v-model="form.currency" :options="currencyOptions" />
      </FormGroup>

      <h3 style="grid-column: 1 / -1; font-size: 0.85rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin: 0.5rem 0;">Logistique</h3>
      <FormGroup label="Délai de livraison (jours)">
        <Input v-model.number="form.delivery_delay" type="number" min="0" />
      </FormGroup>
      <FormGroup label="Montant minimum de commande">
        <Input v-model.number="form.minimum_order_amount" type="number" step="0.001" min="0" />
      </FormGroup>

      <h3 style="grid-column: 1 / -1; font-size: 0.85rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin: 0.5rem 0;">Notes</h3>
      <FormGroup label="Notes">
        <Input v-model="form.notes" type="textarea" rows="3" placeholder="Notes internes..." />
      </FormGroup>
      <Checkbox v-model="form.preferred" label="Fournisseur préféré" />
      <FormGroup label="Évaluation (1-5)">
        <Select v-model.number="form.rating" :options="ratingOptions" />
      </FormGroup>
    </div>

    <div v-if="formError" class="alert-banner alert-banner-danger">{{ formError }}</div>

    <template #footer>
      <button class="touch-btn touch-btn-secondary" @click="$emit('close')">Annuler</button>
      <button class="touch-btn" :disabled="saving" @click="submit">
        <span v-if="saving" class="spinner" style="display: inline-block; width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%;" />
        <span v-else>{{ supplier ? 'Enregistrer' : 'Créer' }}</span>
      </button>
    </template>
  </Modal>
</template>

<style scoped>
.supplier-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}
</style>
