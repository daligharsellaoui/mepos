// ============================================================
// mePOS Platform — Internationalization
// ============================================================

import { DEFAULT_LOCALE } from '@mepos/constants'

const translations = {
  fr: {
    // Common
    app: {
      name: 'mePOS',
      loading: 'Chargement...',
      error: 'Une erreur est survenue',
      save: 'Enregistrer',
      cancel: 'Annuler',
      confirm: 'Confirmer',
      delete: 'Supprimer',
      edit: 'Modifier',
      create: 'Créer',
      search: 'Rechercher...',
      filter: 'Filtrer',
      close: 'Fermer',
      back: 'Retour',
      next: 'Suivant',
      previous: 'Précédent',
      noData: 'Aucune donnée',
      offline: 'Hors ligne',
      online: 'En ligne',
      sync: 'Synchronisation',
      actions: 'Actions',
    },
    // Navigation
    nav: {
      dashboard: 'Tableau de Bord',
      inventory: 'Inventaire',
      losses: 'Pertes & Gâche',
      transfers: 'Transferts',
      forecast: 'Prévisions',
      suppliers: 'Fournisseurs',
      purchases: 'Achats',
      recipes: 'Recettes',
      settings: 'Paramétrage',
      notifications: 'Notifications',
      journal: "Journal d'Activité",
      agents: 'Agents Sync',
      batches: 'Gestion des Lots',
      counts: 'Inventaire Physique',
      mappings: 'Mappages',
      sync: 'Sync Dashboard',
      tenant: 'Paramètres Restaurant',
    },
    // Auth
    auth: {
      login: 'Connexion',
      logout: 'Déconnexion',
      username: "Nom d'utilisateur",
      password: 'Mot de passe',
      loginTitle: 'Bienvenue sur mePOS',
      loginSubtitle: 'Connectez-vous pour continuer',
      loginError: 'Identifiants incorrects',
      sessionExpired: 'Session expirée',
      roleAdmin: 'Administrateur',
      roleManager: 'Gérant',
      roleCook: 'Cuisinier',
    },
    // Inventory
    inventory: {
      stock: 'Stock',
      department: 'Département',
      ingredient: 'Ingrédient',
      quantity: 'Quantité',
      unit: 'Unité',
      unitPrice: 'Prix Unitaire',
      threshold: 'Seuil d\'alerte',
      lowStock: 'Stock bas',
      outOfStock: 'Rupture de stock',
      adjust: 'Ajuster',
      movement: 'Mouvement',
      movements: 'Mouvements',
    },
    // Losses
    losses: {
      title: 'Pertes & Gâche',
      declare: 'Déclarer une perte',
      reason: 'Motif',
      dryLoss: 'Perte Sèche',
      opportunityLoss: 'Manque à Gagner',
      alert: 'ALERTE : Perte Détectée',
    },
    // Transfers
    transfers: {
      title: 'Transferts',
      request: 'Demander un transfert',
      approve: 'Approuver',
      reject: 'Rejeter',
      pending: 'En attente',
      source: 'Source',
      destination: 'Destination',
    },
    // Suppliers
    suppliers: {
      title: 'Fournisseurs',
      add: 'Ajouter un fournisseur',
      edit: 'Modifier le fournisseur',
      contact: 'Contact',
      email: 'Email',
      phone: 'Téléphone',
      preferred: 'Favori',
      score: 'Score',
      active: 'Actif',
      archived: 'Archivé',
    },
    // Status labels
    status: {
      active: 'Actif',
      inactive: 'Inactif',
      draft: 'Brouillon',
      pendingApproval: 'En attente',
      approved: 'Approuvé',
      rejected: 'Rejeté',
      ordered: 'Commandé',
      partiallyReceived: 'Partiellement reçu',
      received: 'Reçu',
      cancelled: 'Annulé',
      closed: 'Clôturé',
      pending: 'En attente',
      completed: 'Terminé',
      inProgress: 'En cours',
      archived: 'Archivé',
    },
    // Time
    time: {
      now: 'à l\'instant',
      minutesAgo: 'il y a {n} min',
      hoursAgo: 'il y a {n}h',
      daysAgo: 'il y a {n} jour{s}',
      today: 'Aujourd\'hui',
      yesterday: 'Hier',
    },
    // Errors
    errors: {
      generic: 'Une erreur est survenue',
      network: 'Erreur de connexion',
      notFound: 'Page non trouvée',
      forbidden: 'Accès refusé',
      unauthorized: 'Non authentifié',
      validation: 'Erreur de validation',
    },
  },
  en: {
    app: {
      name: 'mePOS',
      loading: 'Loading...',
      error: 'An error occurred',
      save: 'Save',
      cancel: 'Cancel',
      confirm: 'Confirm',
      delete: 'Delete',
      edit: 'Edit',
      create: 'Create',
      search: 'Search...',
      filter: 'Filter',
      close: 'Close',
      back: 'Back',
      next: 'Next',
      previous: 'Previous',
      noData: 'No data',
      offline: 'Offline',
      online: 'Online',
      sync: 'Sync',
      actions: 'Actions',
    },
    nav: {
      dashboard: 'Dashboard',
      inventory: 'Inventory',
      losses: 'Losses & Waste',
      transfers: 'Transfers',
      forecast: 'Forecast',
      suppliers: 'Suppliers',
      purchases: 'Purchases',
      recipes: 'Recipes',
      settings: 'Settings',
      notifications: 'Notifications',
      journal: 'Activity Journal',
      agents: 'Sync Agents',
      batches: 'Batch Management',
      counts: 'Inventory Counts',
      mappings: 'Mappings',
      sync: 'Sync Dashboard',
      tenant: 'Restaurant Settings',
    },
    auth: {
      login: 'Login',
      logout: 'Logout',
      username: 'Username',
      password: 'Password',
      loginTitle: 'Welcome to mePOS',
      loginSubtitle: 'Sign in to continue',
      loginError: 'Invalid credentials',
      sessionExpired: 'Session expired',
      roleAdmin: 'Administrator',
      roleManager: 'Manager',
      roleCook: 'Cook',
    },
  },
}

let currentLocale = DEFAULT_LOCALE

/**
 * Get the current locale
 */
export function getLocale() {
  return currentLocale
}

/**
 * Set the application locale
 */
export function setLocale(locale) {
  const validLocales = Object.keys(translations)
  currentLocale = validLocales.includes(locale) ? locale : DEFAULT_LOCALE
}

/**
 * Get a translation by key path (e.g., 'app.name', 'nav.dashboard')
 */
export function t(key, params = {}) {
  const keys = key.split('.')
  let value = translations[currentLocale]

  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k]
    } else {
      // Fallback to French
      let fallback = translations.fr
      for (const fk of keys) {
        if (fallback && typeof fallback === 'object' && fk in fallback) {
          fallback = fallback[fk]
        } else {
          return key
        }
      }
      return fallback || key
    }
  }

  if (typeof value === 'string') {
    // Replace params
    return value.replace(/\{(\w+)\}/g, (_, p) => params[p] !== undefined ? params[p] : `{${p}}`)
  }

  return value || key
}

/**
 * Check if a key exists in the current locale
 */
export function hasTranslation(key) {
  const keys = key.split('.')
  let value = translations[currentLocale]
  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k]
    } else {
      return false
    }
  }
  return true
}

/**
 * Get all available locales
 */
export function getAvailableLocales() {
  return Object.keys(translations)
}

/**
 * Create a translation function with pre-set locale
 */
export function createT(locale) {
  return (key, params) => {
    const saved = currentLocale
    setLocale(locale)
    const result = t(key, params)
    setLocale(saved)
    return result
  }
}

export default {
  t,
  setLocale,
  getLocale,
  hasTranslation,
  getAvailableLocales,
  createT,
}
