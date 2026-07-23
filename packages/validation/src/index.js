// ============================================================
// mePOS Platform — Validation Helpers
// ============================================================

import { VALID_USER_ROLES } from '@mepos/constants'

// ── String Validators ──

/**
 * Check if a value is a non-empty string
 */
export function isNonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0
}

/**
 * Check if a string has a minimum length
 */
export function hasMinLength(value, min) {
  return typeof value === 'string' && value.trim().length >= min
}

/**
 * Check if a string has a maximum length
 */
export function hasMaxLength(value, max) {
  return typeof value === 'string' && value.trim().length <= max
}

/**
 * Check if a string matches a regex pattern
 */
export function matchesPattern(value, pattern) {
  return typeof value === 'string' && pattern.test(value)
}

/**
 * Check if a string is a valid email
 */
export function isValidEmail(value) {
  return matchesPattern(value, /^[^\s@]+@[^\s@]+\.[^\s@]+$/)
}

/**
 * Check if a string is a valid phone number (Tunisian or international)
 */
export function isValidPhone(value) {
  return matchesPattern(value, /^(\+?216)?[0-9]{8}$/)
}

// ── Number Validators ──

/**
 * Check if a value is a valid number
 */
export function isValidNumber(value) {
  if (value === null || value === undefined) return false
  const num = typeof value === 'number' ? value : parseFloat(value)
  return !isNaN(num) && isFinite(num)
}

/**
 * Check if a number is positive
 */
export function isPositive(value) {
  return isValidNumber(value) && parseFloat(value) > 0
}

/**
 * Check if a number is non-negative
 */
export function isNonNegative(value) {
  return isValidNumber(value) && parseFloat(value) >= 0
}

/**
 * Check if a number is within a range
 */
export function isInRange(value, min, max) {
  const num = parseFloat(value)
  return isValidNumber(value) && num >= min && num <= max
}

/**
 * Check if a number is an integer
 */
export function isInteger(value) {
  return Number.isInteger(value) || (isValidNumber(value) && Number.isInteger(parseFloat(value)))
}

// ── Object Validators ──

/**
 * Check if a value is a plain object
 */
export function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Check if an object has all required keys
 */
export function hasRequiredKeys(obj, keys) {
  if (!isObject(obj)) return false
  return keys.every(key => obj[key] !== undefined && obj[key] !== null && obj[key] !== '')
}

/**
 * Check if a value is one of the allowed values
 */
export function isOneOf(value, allowed) {
  return allowed.includes(value)
}

// ── Business Validators ──

/**
 * Check if a role string is valid
 */
export function isValidRole(role) {
  return VALID_USER_ROLES.includes(role)
}

/**
 * Check if a quantity is valid for stock operations
 */
export function isValidQuantity(quantity) {
  return isValidNumber(quantity) && parseFloat(quantity) >= 0
}

/**
 * Check if a price is valid
 */
export function isValidPrice(price) {
  return isValidNumber(price) && parseFloat(price) >= 0
}

/**
 * Check if a unit is valid
 */
const VALID_UNITS = ['g', 'kg', 'ml', 'l', 'pcs', 'sac', 'caisse', 'paquet', 'bte', 'carton', 'sachet', 'bouteille']
export function isValidUnit(unit) {
  return isNonEmpty(unit) && VALID_UNITS.includes(unit)
}

// ── Form Validation ──

/**
 * Create a validation result
 */
function result(isValid, message) {
  return { isValid, message: message || '' }
}

/**
 * Validate a login form
 */
export function validateLogin(data) {
  const errors = {}
  if (!isNonEmpty(data.username)) errors.username = "Nom d'utilisateur requis"
  if (!isNonEmpty(data.password)) errors.password = 'Mot de passe requis'
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate a user creation form
 */
export function validateUserForm(data) {
  const errors = {}
  if (!isNonEmpty(data.username)) errors.username = "Nom d'utilisateur requis"
  else if (!hasMinLength(data.username, 3)) errors.username = 'Minimum 3 caractères'

  if (!isNonEmpty(data.password)) errors.password = 'Mot de passe requis'
  else if (!hasMinLength(data.password, 6)) errors.password = 'Minimum 6 caractères'

  if (!isValidRole(data.role)) errors.role = 'Rôle invalide'

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate an ingredient form
 */
export function validateIngredientForm(data) {
  const errors = {}
  if (!isNonEmpty(data.name)) errors.name = 'Nom requis'
  if (!isNonEmpty(data.unit)) errors.unit = 'Unité requise'
  if (!isValidPrice(data.purchase_price_per_unit)) errors.purchase_price_per_unit = 'Prix invalide'

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate a supplier form
 */
export function validateSupplierForm(data) {
  const errors = {}
  if (!isNonEmpty(data.name)) errors.name = 'Nom requis'
  if (data.email && !isValidEmail(data.email)) errors.email = 'Email invalide'
  if (data.phone && !isValidPhone(data.phone)) errors.phone = 'Téléphone invalide'

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate a recipe form
 */
export function validateRecipeForm(data) {
  const errors = {}
  if (!isNonEmpty(data.name)) errors.name = 'Nom requis'
  if (!isValidPrice(data.sale_price)) errors.sale_price = 'Prix de vente invalide'

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate a transfer request form
 */
export function validateTransferForm(data) {
  const errors = {}
  if (!data.source_department_id) errors.source_department_id = 'Département source requis'
  if (!data.destination_department_id) errors.destination_department_id = 'Département destination requis'
  if (!data.ingredient_id) errors.ingredient_id = 'Ingrédient requis'
  if (!isPositive(data.quantity)) errors.quantity = 'Quantité positive requise'

  if (data.source_department_id && data.destination_department_id &&
      data.source_department_id === data.destination_department_id) {
    errors.destination_department_id = 'Les départements doivent être différents'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate a purchase order form
 */
export function validatePurchaseOrderForm(data) {
  const errors = {}
  if (!data.supplier_id) errors.supplier_id = 'Fournisseur requis'
  if (!data.warehouse_id) errors.warehouse_id = 'Entrepôt requis'
  if (!data.items || data.items.length === 0) errors.items = 'Au moins un article requis'

  if (data.items) {
    data.items.forEach((item, i) => {
      if (!item.ingredient_id) errors[`items[${i}].ingredient_id`] = 'Ingrédient requis'
      if (!isPositive(item.ordered_quantity)) errors[`items[${i}].ordered_quantity`] = 'Quantité positive requise'
      if (!isValidPrice(item.unit_price)) errors[`items[${i}].unit_price`] = 'Prix unitaire invalide'
    })
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validate pagination parameters
 */
export function validatePagination(params) {
  const errors = {}
  const limit = parseInt(params.limit, 10)
  const offset = parseInt(params.offset, 10)

  if (params.limit !== undefined && (!isInteger(limit) || limit < 1 || limit > 100)) {
    errors.limit = 'Limite doit être entre 1 et 100'
  }
  if (params.offset !== undefined && (!isInteger(offset) || offset < 0)) {
    errors.offset = 'Offset doit être un nombre positif'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

export default {
  isNonEmpty,
  hasMinLength,
  hasMaxLength,
  isValidEmail,
  isValidPhone,
  isValidNumber,
  isPositive,
  isNonNegative,
  isInRange,
  isInteger,
  isObject,
  hasRequiredKeys,
  isOneOf,
  isValidRole,
  isValidQuantity,
  isValidPrice,
  isValidUnit,
  validateLogin,
  validateUserForm,
  validateIngredientForm,
  validateSupplierForm,
  validateRecipeForm,
  validateTransferForm,
  validatePurchaseOrderForm,
  validatePagination,
}
