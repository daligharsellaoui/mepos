# Event Flow Architecture

```mermaid
graph TB
    subgraph "📡 Event Bus (Node.js EventEmitter)"
        BUS[Event Bus<br/>maxListeners: 100]
    end

    subgraph "🔵 Event Sources"
        STOCK_SVC[Stock Service<br/>movements · adjustments]
        LOSS_SVC[Loss Service<br/>losses · waste]
        TRANSFER_SVC[Transfer Service<br/>transfers · approvals]
        PURCHASE_SVC[Purchase Service<br/>orders · receptions]
        POS_SVC[POS Service<br/>orders · payments]
    end

    subgraph "🟢 Event Types"
        INVENTORY_EVENTS[Inventory Events<br/>STOCK_ADJUSTED · STOCK_LOW<br/>STOCK_OUT · STOCK_CRITICAL<br/>STOCK_RECOVERED]
        LOSS_EVENTS[Loss Events<br/>LOSS_DECLARED]
        TRANSFER_EVENTS[Transfer Events<br/>TRANSFER_REQUESTED<br/>TRANSFER_APPROVED<br/>TRANSFER_REJECTED]
        PURCHASE_EVENTS[Purchase Events<br/>PURCHASE_ORDER_CREATED<br/>PURCHASE_ORDER_APPROVED]
        DATA_EVENTS[Data SSE Events<br/>DATA_STOCKS_UPDATED<br/>DATA_LOSS_CREATED<br/>DATA_INGREDIENT_UPDATED]
    end

    subgraph "🟠 Event Handlers"
        NOTIF_DISPATCHER[Notification Dispatcher<br/>Creates and dispatches notifications]
        ACTIVITY_JOURNAL[Activity Journal<br/>Records audit trail]
        SSE_BROADCAST[SSE Broadcast<br/>Pushes to connected clients]
        PUSH_SERVICE[Push Service<br/>Web Push notifications]
    end

    subgraph "🟣 Outputs"
        NOTIFICATIONS[(notifications<br/>table)]
        JOURNAL[(activity_journal<br/>table)]
        SSE_STREAM[SSE /api/v1/notifications/stream<br/>SSE /api/v1/data/stream]
        PUSH_BROWSER[Browser Push<br/>Notification]
    end

    %% Event sources → Bus
    STOCK_SVC -->|emit| BUS
    LOSS_SVC -->|emit| BUS
    TRANSFER_SVC -->|emit| BUS
    PURCHASE_SVC -->|emit| BUS
    POS_SVC -->|emit| BUS

    %% Bus → Event types
    BUS --> INVENTORY_EVENTS
    BUS --> LOSS_EVENTS
    BUS --> TRANSFER_EVENTS
    BUS --> PURCHASE_EVENTS
    BUS --> DATA_EVENTS

    %% Event types → Handlers
    INVENTORY_EVENTS --> NOTIF_DISPATCHER
    LOSS_EVENTS --> NOTIF_DISPATCHER
    TRANSFER_EVENTS --> NOTIF_DISPATCHER
    PURCHASE_EVENTS --> NOTIF_DISPATCHER
    LOSS_EVENTS --> ACTIVITY_JOURNAL
    TRANSFER_EVENTS --> ACTIVITY_JOURNAL
    PURCHASE_EVENTS --> ACTIVITY_JOURNAL
    INVENTORY_EVENTS --> SSE_BROADCAST
    LOSS_EVENTS --> SSE_BROADCAST
    DATA_EVENTS --> SSE_BROADCAST
    NOTIF_DISPATCHER --> PUSH_SERVICE

    %% Handlers → Outputs
    NOTIF_DISPATCHER --> NOTIFICATIONS
    ACTIVITY_JOURNAL --> JOURNAL
    SSE_BROADCAST --> SSE_STREAM
    PUSH_SERVICE --> PUSH_BROWSER

    %% Styling
    classDef bus fill:#6366f1,color:#fff,stroke:#4338ca
    classDef source fill:#3b82f6,color:#fff,stroke:#2563eb
    classDef event fill:#10b981,color:#fff,stroke:#059669
    classDef handler fill:#f59e0b,color:#fff,stroke:#d97706
    classDef output fill:#ef4444,color:#fff,stroke:#dc2626
    class BUS bus
    class STOCK_SVC,LOSS_SVC,TRANSFER_SVC,PURCHASE_SVC,POS_SVC source
    class INVENTORY_EVENTS,LOSS_EVENTS,TRANSFER_EVENTS,PURCHASE_EVENTS,DATA_EVENTS event
    class NOTIF_DISPATCHER,ACTIVITY_JOURNAL,SSE_BROADCAST,PUSH_SERVICE handler
    class NOTIFICATIONS,JOURNAL,SSE_STREAM,PUSH_BROWSER output
```
