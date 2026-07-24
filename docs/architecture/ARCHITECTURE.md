# mePOS Platform Architecture

> **Version:** 1.0.0
> **Last Updated:** July 23, 2026
> **Stack:** Vue 3 + JavaScript · Express + TypeScript · PostgreSQL · npm Workspaces

---

## Architecture Overview

The mePOS Platform is a **multi-product monorepo** housing multiple independently deployable restaurant management applications on a shared platform layer.

```
mepos-platform/
├── apps/                          ← Independently deployable applications
│   ├── mepos-stock/               ← Inventory, recipes, suppliers, procurement
│   ├── mepos-caisse/              ← Point of Sale (tablet-first POS)
│   └── sync-agent/                ← POS synchronization agent
├── packages/                      ← Shared platform packages (see below)
├── docs/                          ← Architecture, API, diagram documentation
├── scripts/                       ← Build, migration, and dev utility scripts
└── docker/                        ← Docker Compose for all applications
```

### Design Principles

1. **Zero Code Duplication** — Every shared concern lives in exactly one package
2. **Independent Deployability** — Apps can be built, deployed, and scaled independently
3. **Tenant-First** — Every component is tenant-aware from the ground up
4. **Offline-Ready** — Architecture supports offline queues, optimistic updates, and sync
5. **Event-Driven** — Business events drive notifications, SSE updates, and activity journal
6. **Consistent UX** — Shared design system ensures visual coherence across all apps

---

## Architecture Diagrams

Comprehensive Mermaid diagrams are available in the `diagrams/` directory:

| Diagram | File | Description |
|---------|------|-------------|
| System Overview | [`diagrams/system-overview.md`](./diagrams/system-overview.md) | High-level component view — apps, packages, backend, data stores, external actors |
| Deployment | [`diagrams/deployment.md`](./diagrams/deployment.md) | Docker Compose architecture — nginx, Express, PostgreSQL, ports, network |
| Package Dependencies | [`diagrams/package-dependencies.md`](./diagrams/package-dependencies.md) | Full dependency graph across all 18 @mepos/* packages and 2 applications |
| Authentication Flow | [`diagrams/auth-flow.md`](./diagrams/auth-flow.md) | Login sequence, JWT middleware chain, token lifecycle |
| Multi-Tenant Isolation | [`diagrams/multi-tenant.md`](./diagrams/multi-tenant.md) | Tenant-scoped data model, query isolation, middleware flow |
| Event Flow | [`diagrams/event-flow.md`](./diagrams/event-flow.md) | EventEmitter sources, event types, handlers, and outputs |
| POS Order Flow | [`diagrams/pos-order-flow.md`](./diagrams/pos-order-flow.md) | Order creation → kitchen → payment state machine + sequence |
| Stock Flows | [`diagrams/stock-flows.md`](./diagrams/stock-flows.md) | Loss management, transfer workflow, recipe costing, forecast engine |
| Sync Agent Flow | [`diagrams/sync-agent-flow.md`](./diagrams/sync-agent-flow.md) | External POS sync pipeline: poll → transform → map → import |
| Request Lifecycle | [`diagrams/request-lifecycle.md`](./diagrams/request-lifecycle.md) | Full request path: nginx → security → auth → route → service → db → response |

---

## Package Dependency Graph

```
                        ┌──────────────────────────────┐
                        │       mePOS Platform          │
                        │      (Root Workspace)         │
                        └──────┬───────────────────────┘
                               │
         ┌─────────────────────┼──────────────────────┐
         │                     │                      │
         ▼                     ▼                      ▼
  ┌────────────┐       ┌──────────────┐       ┌──────────────┐
  │ mePOS Stock│       │ mePOS Caisse  │       │  Sync Agent   │
  └──────┬─────┘       └──────┬────────┘       └──────┬───────┘
         │                    │                       │
         └─────────┬──────────┘───────────────────────┘
                   │
                   ▼
    ┌──────────────────────────────────────────────┐
    │          Shared Platform Packages              │
    │  (@mepos/*)                                    │
    │                                                 │
    │  Tier 1 (no deps):                              │
    │    constants  shared-types  utils               │
    │                                                 │
    │  Tier 2 (depend on Tier 1):                     │
    │    theme  config  validation  icons  logger     │
    │                                                 │
    │  Tier 3 (depend on Tier 1+2):                   │
    │    auth  permissions  event-contracts           │
    │    websocket  composables  i18n                 │
    │                                                 │
    │  Tier 4 (depend on Tier 3):                     │
    │    api-client  hooks  design-system             │
    │                                                 │
    │  Tier 5 (depend on Tier 4):                     │
    │    ui  notifications                            │
    └──────────────────────────────────────────────┘
```

---

## Package Descriptions

### Tier 1 — Foundation (Zero Dependencies)

| Package | Description | Key Exports |
|---------|-------------|-------------|
| `@mepos/constants` | Business enums, role hierarchy, event names, storage keys | `USER_ROLES`, `EVENTS`, `ROLE_HIERARCHY`, `STORAGE_KEYS` |
| `@mepos/shared-types` | TypeScript interfaces & DTOs for all entities | `SafeUser`, `Notification`, `PurchaseOrder`, etc. |
| `@mepos/utils` | Date formatting (French locale), currency, array/string helpers | `formatDate`, `formatCurrency`, `timeAgo`, `groupBy` |

### Tier 2 — Infrastructure

| Package | Description | Key Exports |
|---------|-------------|-------------|
| `@mepos/theme` | Design tokens (colors, spacing, typography, animations) | `colors`, `spacing`, `typography`, `generateCSSVariables()` |
| `@mepos/config` | Environment config for backend/frontend | `getBackendConfig()`, `getFrontendConfig()`, `validateBackendConfig()` |
| `@mepos/validation` | Form and business validation rules | `validateLogin()`, `validateSupplierForm()`, `isValidEmail()` |
| `@mepos/icons` | SVG icon library (Feather-style) | `ICONS`, `renderIcon(name, size)`, `getIconNames()` |
| `@mepos/logger` | Structured logging with correlation IDs | `logger`, `setCorrelationId()`, `generateCorrelationId()` |

### Tier 3 — Core Services

| Package | Description | Key Exports |
|---------|-------------|-------------|
| `@mepos/auth` | JWT signing/verification, password hashing, session management | `signToken()`, `verifyToken()`, `hashPassword()`, `getStoredUser()` |
| `@mepos/permissions` | RBAC permission matrix, route guards, can() checks | `can()`, `canAccessRoute()`, `getPermissionsForRole()`, `PERMISSIONS` |
| `@mepos/event-contracts` | Typed event payload builders for the event bus | `buildLossDeclaredEvent()`, `getEventDomain()`, `EVENTS` |
| `@mepos/websocket` | SSE client with reconnection, exponential backoff | `createSseConnection()`, `createNotificationSse()`, `createDataStreamSse()` |
| `@mepos/composables` | Vue 3 composables (offline, polling, breakpoints, etc.) | `useOffline()`, `usePolling()`, `useBreakpoint()`, `useLocalStorage()` |
| `@mepos/i18n` | French/English translations | `t()`, `setLocale()`, `getLocale()`, translations dictionary |

### Tier 4 — Frontend Packages

| Package | Description | Key Exports |
|---------|-------------|-------------|
| `@mepos/api-client` | Typed Axios client with JWT interceptors, all API methods | `createApiClient()`, `createTypedApi()`, `handleResponse()` |
| `@mepos/hooks` | Re-exports composables (convenience alias) | `useOffline`, `usePolling`, `useBreakpoint`, etc. |
| `@mepos/ui` | **Design System + Vue 3 component library** (merged from former `@mepos/design-system`) | `src/design-system.css` (CSS), components from `src/index.js` |

### Tier 5 — UX Packages

| Package | Description | Key Exports |
|---------|-------------|-------------|
| `@mepos/notifications` | Email notification system (SSE, push, UI) | `createNotificationStore()`, `NotificationBell`, `NotificationDropdown` |
| `@mepos/notifications` | Email notification system (SSE, push, UI) | `createNotificationStore()`, `NotificationBell`, `NotificationDropdown` |

---

## Authentication Flow

```
User → Login Form → POST /api/v1/auth/login
                        ↓
                  Auth Service
                  (authenticateUser)
                        ↓
              ┌─── PG mode? ───┐
              ↓                 ↓
          PostgreSQL        Demo DB
              ↓                 ↓
         Verify bcrypt     Verify bcrypt
         hash              or plaintext
              ↓                 ↓
          Generate JWT ←── signToken()
              ↓
        Response: { user, token }
              ↓
        Frontend stores in localStorage
        (mepos_user, mepos_token)
              ↓
        Axios interceptor attaches
        Authorization: Bearer <token>
              ↓
        authMiddleware (backend)
        verifies JWT on every request
              ↓
        tenantContextMiddleware
        extracts tenantId from JWT
```

---

## Multi-Tenant Data Isolation

```
Request → authMiddleware → tenantContextMiddleware → Service
                                 │                        │
                                 ▼                        ▼
                          req.tenantId =         WHERE tenant_id = $1
                          user.tenantId
                                 │
                          ┌──────┴──────┐
                          │             │
                     Platform Admin   Regular User
                     (tenantId=null)  (tenantId=scoped)
                          │             │
                     Access all        Access only
                     tenants           their tenant
```

---

## Event Flow

```
Business Action (e.g., Loss Declared)
    ↓
Service calls eventBus.emit(Events.LOSS_DECLARED, payload)
    ↓
┌─────────────────────────────────────────────────────┐
│           Event Bus (EventEmitter)                   │
│                                                      │
│  Listeners:                                          │
│  ├─ notification-dispatcher → creates Notification  │
│  ├─ activityJournal.service → records Journal Entry │
│  └─ SSE broadcast → pushes to connected clients      │
└─────────────────────────────────────────────────────┘
    ↓
Frontend receives SSE event → updates Pinia store
```

---

## Offline Architecture

```
User Action → isOnline?
    ↓               ↓
  Yes              No
    ↓               ↓
API Call →     Queue request +
Success        Optimistic UI update
    ↓               ↓
Update UI     Reconnect →
              Retry queue
              (FIFO, with backoff)
```

---

## mePOS Caisse Architecture

### POS-specific Modules

| Module | Purpose | Status |
|--------|---------|--------|
| Orders | Order creation, modification, splitting | Architecture |
| Tables | Table management, section assignment | Architecture |
| Products | Product catalog, modifiers, categories | Architecture |
| Payments | Split payments, tipping, payment types | Architecture |
| Customers | Customer lookup, loyalty, history | Architecture |
| Kitchen | KDS display, order routing, timing | Architecture |
| Register | Cash drawer, opening/closing, counts | Architecture |
| Reports | Sales reports, hourly/daily trends | Architecture |

### Tablet-First Layout

```
┌──────────────────────────────────────────────────┐
│  Header: mePOS Caisse   | 🧾 | 💬 | 👤 | ⏰     │
├────────────────────┬─────────────────────────────┤
│                    │                             │
│  Sidebar (touch)  │      Main Content Area       │
│                    │                             │
│  📊 Dashboard     │   (router-view)              │
│  🧾 Orders        │   - Full-screen POS          │
│  🪑 Tables        │   - Tablet optimized          │
│  🍳 Kitchen       │   - Touch interactions        │
│  💳 Payments      │   - Fast transitions          │
│  👥 Customers     │                             │
│  💰 Register      │                             │
│  📈 Reports       │                             │
│  ⚙️ Settings      │                             │
│                    │                             │
└────────────────────┴─────────────────────────────┘
```

---

## Implementation Roadmap

| Phase | Duration | Deliverables |
|-------|----------|-------------|
| **P0 — Foundation** | Week 1 | Monorepo scaffold, `@mepos/constants`, `@mepos/shared-types`, `@mepos/utils`, `@mepos/config` ✅ |
| **P1 — Core Infrastructure** | Week 2 | `@mepos/theme`, `@mepos/icons`, `@mepos/validation`, `@mepos/logger` ✅ |
| **P2 — Backend Services** | Week 3 | `@mepos/auth`, `@mepos/permissions`, `@mepos/event-contracts` ✅ |
| **P3 — Frontend Packages** | Week 4 | `@mepos/api-client`, `@mepos/websocket`, `@mepos/composables`, `@mepos/notifications`, `@mepos/i18n`, `@mepos/hooks` ✅ |
| **P4 — UI Library** | Week 5 | `@mepos/ui` — all base components + documentation ✅ |
| **P5 — Stock Migration** | Week 6 | Migrate mePOS Stock to consume all `@mepos/*` packages 🔲 |
| **P6 — POS App** | Week 7-8 | Create mePOS Caisse with full tablet POS interface 🔲 |
| **P7 — Validation** | Week 8 | Full testing, Docker builds, documentation 🔲 |

---

## Risks

1. **Frontend JS → TS conversion** — High effort. Strategy: Keep JS, add JSDoc.
2. **Demo mode complexity** — Keep in Stock for now; extract later.
3. **Breaking existing functionality** — Every extraction step must verify Stock still works.
4. **CSS regression** — Extract theme tokens first, then rebuild CSS on top.
5. **Package version drift** — npm workspaces handles this (single version).
