# Package Dependency Graph

```mermaid
graph LR
    %% Tier Colors
    classDef tier1 fill:#6366f1,color:#fff,stroke:#4338ca
    classDef tier2 fill:#8b5cf6,color:#fff,stroke:#7c3aed
    classDef tier3 fill:#10b981,color:#fff,stroke:#059669
    classDef tier4 fill:#f59e0b,color:#fff,stroke:#d97706
    classDef tier5 fill:#ef4444,color:#fff,stroke:#dc2626
    classDef app fill:#1e293b,color:#fff,stroke:#0f172a

    %% Tier labels
    TL1[Tier 1: Foundation]:::tier1
    TL2[Tier 2: Infrastructure]:::tier2
    TL3[Tier 3: Core Services]:::tier3
    TL4[Tier 4: Frontend]:::tier4
    TL5[Tier 5: UX]:::tier5

    %% Tier 1 — Foundation
    CONSTANTS[<b>@mepos/constants</b><br/>Enums · Events · Roles]:::tier1
    TYPES[<b>@mepos/shared-types</b><br/>Interfaces · DTOs]:::tier1
    UTILS[<b>@mepos/utils</b><br/>Date · Currency · Arrays]:::tier1

    %% Tier 2 — Infrastructure
    THEME[<b>@mepos/theme</b><br/>Design Tokens · CSS Vars]:::tier2
    CONFIG[<b>@mepos/config</b><br/>Env Config]:::tier2
    VALIDATION[<b>@mepos/validation</b><br/>Form Validation]:::tier2
    ICONS[<b>@mepos/icons</b><br/>SVG Icons]:::tier2
    LOGGER[<b>@mepos/logger</b><br/>Structured Logging]:::tier2

    %% Tier 3 — Core Services
    AUTH[<b>@mepos/auth</b><br/>JWT · bcrypt · Sessions]:::tier3
    PERMS[<b>@mepos/permissions</b><br/>RBAC · Guards]:::tier3
    EVENTS[<b>@mepos/event-contracts</b><br/>Event Payloads]:::tier3
    WS[<b>@mepos/websocket</b><br/>SSE Client]:::tier3
    COMPOSABLES[<b>@mepos/composables</b><br/>Vue Composables]:::tier3
    I18N[<b>@mepos/i18n</b><br/>Translations]:::tier3

    %% Tier 4 — Frontend
    API_CLIENT[<b>@mepos/api-client</b><br/>Axios · JWT · Interceptors]:::tier4
    HOOKS[<b>@mepos/hooks</b><br/>Composable Re-exports]:::tier4
    UI[<b>@mepos/ui</b><br/>Design System + Vue Components<br/>22 Components + CSS]:::tier4

    %% Tier 5 — UX
    NOTIF[<b>@mepos/notifications</b><br/>SSE · Push · UI Store]:::tier5

    %% Applications
    STOCK[<b>mePOS Stock</b><br/>apps/mepos-stock]:::app
    CAISSE[<b>mePOS Caisse</b><br/>apps/mepos-caisse]:::app

    %% Dependencies: Tier 2 → Tier 1
    VALIDATION --> CONSTANTS
    AUTH --> CONSTANTS
    PERMS --> CONSTANTS
    EVENTS --> CONSTANTS
    I18N --> CONSTANTS
    API_CLIENT --> CONSTANTS

    %% Tier 3 → Tier 2
    AUTH --> UTILS
    API_CLIENT --> UTILS
    UI --> UTILS
    UI --> ICONS

    %% Tier 4 → Tier 3
    API_CLIENT --> AUTH
    HOOKS --> COMPOSABLES
    NOTIF --> WS
    NOTIF --> API_CLIENT

    %% Tier 5 → Tier 4
    NOTIF --> UI
    NOTIF --> API_CLIENT

    %% Applications → All Packages
    STOCK --> UI
    STOCK --> NOTIF
    STOCK --> API_CLIENT
    STOCK --> AUTH
    STOCK --> PERMS
    STOCK --> THEME
    STOCK --> CONSTANTS
    STOCK --> UTILS
    STOCK --> ICONS
    STOCK --> COMPOSABLES

    CAISSE --> UI
    CAISSE --> NOTIF
    CAISSE --> API_CLIENT
    CAISSE --> AUTH
    CAISSE --> PERMS
    CAISSE --> THEME
    CAISSE --> CONSTANTS
    CAISSE --> UTILS
    CAISSE --> ICONS
    CAISSE --> COMPOSABLES
```
