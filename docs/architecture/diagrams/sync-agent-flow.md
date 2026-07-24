# Sync Agent Flow

```mermaid
graph TB
    subgraph "🖥️ External POS System (Legacy)"
        POS_DB[(Legacy POS Database<br/>PostgreSQL)]
        POS_TABLES[Tables: tickets · ticket_items<br/>products · payments]
    end

    subgraph "🤖 Sync Agent (Python/Node.js)"
        AGENT[Sync Agent<br/>agent/sync_agent.py]
        CONFIG[Config: sync_config.json<br/>polling_interval · db credentials<br/>sync_tables list]
        
        subgraph "Sync Process"
            POLL[Poll every N seconds<br/>Default: 12s]
            QUERY[SELECT new/updated rows<br/>WHERE sync_at > last_sync]
            TRANSFORM[Transform to mePOS format<br/>Map external products → recipes]
            SEND[POST to API endpoint<br/>/api/v1/import/products]
        end

        HEARTBEAT[Heartbeat every 30s<br/>POST /api/v1/agents/heartbeat]
    end

    subgraph "🏠 mePOS Platform"
        API[Express API<br/>Port 5000]
        
        subgraph "Import Pipeline"
            IMPORT[Import Service<br/>product_mappings]
            MATCH{Matching strategy}
            MATCH -->|Exact name match| AUTO[Auto-map to recipe<br/>confidence: 100%]
            MATCH -->|Fuzzy match > 80%| SUGGEST[Suggest mapping<br/>confidence: 82-99%]
            MATCH -->|No match| UNMAPPED[Unmapped: manual review<br/>mapping_status: 'unmapped']
        end

        subgraph "Stock Engine"
            STOCK[Inventory Stock<br/>movements · deductions]
            RECIPES[Recipe Engine<br/>Cost calculations]
        end
    end

    POS_DB --> POLL
    POLL -->|tickets| QUERY
    QUERY --> TRANSFORM
    TRANSFORM --> SEND
    SEND --> API
    API --> IMPORT
    IMPORT --> MATCH
    AUTO --> STOCK
    SUGGEST --> STOCK
    UNMAPPED -->|UI: Product Mapping View| STOCK
    STOCK --> RECIPES
    AGENT --> HEARTBEAT
    HEARTBEAT --> API
```

```mermaid
sequenceDiagram
    participant POS as Legacy POS DB
    participant Agent as Sync Agent
    participant API as mePOS API
    participant Mappings as Product Mappings
    participant Stock as Stock Engine

    loop Every N seconds (configurable)
        Agent->>POS: SELECT * FROM tickets<br/>WHERE sync_at > $last_sync
        POS-->>Agent: New tickets + items
        Agent->>Agent: Transform to mePOS format
        
        Agent->>API: POST /api/v1/import/products<br/>{ tickets: [...], items: [...] }
        API->>Mappings: Match external products → recipes
        
        alt Exact Match Found
            Mappings->>Stock: Create sales tickets + items
            Stock->>Stock: Deduct ingredient quantities
        else Fuzzy Match (confidence > 80%)
            Mappings->>Mappings: Create suggested mapping<br/>status: 'suggested'
        else No Match
            Mappings->>Mappings: Create unmapped product<br/>status: 'unmapped'
        end
        
        API-->>Agent: { status: "success", stats }
        Agent->>Agent: Update last_sync timestamp
    end

    par Heartbeat every 30s
        Agent->>API: POST /api/v1/agents/heartbeat<br/>{ status: "online", tickets_imported }
        API-->>Agent: { status: "success" }
    end
```
