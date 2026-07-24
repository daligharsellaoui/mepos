# System Overview

```mermaid
graph TB
    subgraph "🌐 mePOS Platform"
        direction TB
        
        subgraph "📱 Applications"
            STOCK[mePOS Stock<br/>Inventory & Recipes]
            CAISSE[mePOS Caisse<br/>Point of Sale]
            SYNC[Sync Agent<br/>POS Connector]
            KDS[mePOS KDS<br/>Kitchen Display]
            MOBILE[mePOS Mobile<br/>Future]
        end

        subgraph "📦 Shared Platform Packages"
            direction TB
            T1[Tier 1: Foundation<br/>constants · shared-types · utils]
            T2[Tier 2: Infrastructure<br/>theme · config · validation · icons · logger]
            T3[Tier 3: Core Services<br/>auth · permissions · event-contracts · websocket · composables · i18n]
            T4[Tier 4: Frontend<br/>api-client · hooks · ui]
            T5[Tier 5: UX<br/>notifications]
        end

        subgraph "🗄️ Backend Services"
            API[Express REST API<br/>Port 5000]
            AUTH[Auth Service<br/>JWT · bcrypt]
            STOCK_SVC[Stock Engine<br/>Movements · Inventory]
            POS_SVC[POS Service<br/>Orders · Payments]
            NOTIF[Notifications<br/>SSE · Push · Email]
            FORECAST[Forecast Engine<br/>7-day MA]
            EVENT_BUS[Event Bus<br/>EventEmitter]
        end

        subgraph "💾 Data Stores"
            PG[(PostgreSQL<br/>Multi-tenant)]
            DEMO[(Demo Mode<br/>In-Memory)]
        end
    end

    subgraph "🧑 External Actors"
        USER[Restaurant Staff<br/>Admin · Manager · Cook]
        CASHIER[Cashier / Server]
        LEGACY_POS[Legacy POS System<br/>External]
    end

    %% Application → Platform dependencies
    STOCK --> T1
    STOCK --> T2
    STOCK --> T3
    STOCK --> T4
    STOCK --> T5
    CAISSE --> T1
    CAISSE --> T2
    CAISSE --> T3
    CAISSE --> T4
    CAISSE --> T5

    %% Application → Backend
    STOCK --> API
    CAISSE --> API

    %% Backend internals
    API --> AUTH
    API --> STOCK_SVC
    API --> POS_SVC
    API --> NOTIF
    API --> FORECAST
    STOCK_SVC --> EVENT_BUS
    POS_SVC --> EVENT_BUS
    EVENT_BUS --> NOTIF

    %% Data
    API --> PG
    API --> DEMO
    AUTH --> PG
    AUTH --> DEMO
    STOCK_SVC --> PG
    STOCK_SVC --> DEMO
    POS_SVC --> PG
    POS_SVC --> DEMO

    %% External
    USER --> STOCK
    CASHIER --> CAISSE
    LEGACY_POS --> SYNC
    SYNC --> API

    %% Styling
    classDef app fill:#6366f1,color:#fff,stroke:#4338ca
    classDef pkg fill:#10b981,color:#fff,stroke:#059669
    classDef backend fill:#f59e0b,color:#fff,stroke:#d97706
    classDef data fill:#ef4444,color:#fff,stroke:#dc2626
    classDef external fill:#6b7280,color:#fff,stroke:#4b5563
    class STOCK,CAISSE,SYNC,KDS,MOBILE app
    class T1,T2,T3,T4,T5 pkg
    class API,AUTH,STOCK_SVC,POS_SVC,NOTIF,FORECAST,EVENT_BUS backend
    class PG,DEMO data
    class USER,CASHIER,LEGACY_POS external
```
