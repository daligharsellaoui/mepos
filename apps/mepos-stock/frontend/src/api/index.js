// ============================================================
// mePOS Stock — API Client
// ============================================================
// Thin wrapper around @mepos/api-client's createTypedApi.
// All endpoint methods are delegated to the shared package.

import { createApiClient, createTypedApi } from '@mepos/api-client'

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'
const client = createApiClient(API_BASE)

// Build and export the typed API with all Stock endpoints
export const api = createTypedApi(client)

export default client
