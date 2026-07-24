# Deployment Architecture

```mermaid
graph TB
    subgraph "🐳 Docker Compose — mepos_network"
        subgraph "Host Ports"
            PORT_5173[Port 5173]
            PORT_5174[Port 5174]
            PORT_5000[Port 5000]
            PORT_5432[Port 5432]
        end

        subgraph "🌍 Public Layer"
            NGINX_STOCK["nginx<br/>mePOS Stock Frontend<br/>apps/mepos-stock/frontend<br/>:80"]
            NGINX_CAISSE["nginx<br/>mePOS Caisse Frontend<br/>apps/mepos-caisse<br/>:80"]
        end

        subgraph "⚙️ Application Layer"
            API["Node.js (Express)<br/>mePOS Stock Backend<br/>apps/mepos-stock/backend<br/>:5000"]
        end

        subgraph "🗄️ Data Layer"
            DB[("PostgreSQL 15<br/>mepos_stock_db<br/>:5432<br/>volume: pgdata")]
        end
    end

    subgraph "🧑 Users"
        BROWSER_STOCK["Browser →<br/>http://localhost:5173<br/>mePOS Stock"]
        BROWSER_CAISSE["Browser →<br/>http://localhost:5174<br/>mePOS Caisse"]
    end

    %% Network flow
    BROWSER_STOCK --> PORT_5173
    PORT_5173 --> NGINX_STOCK
    BROWSER_CAISSE --> PORT_5174
    PORT_5174 --> NGINX_CAISSE
    NGINX_STOCK -->|proxy_pass /api/| API
    NGINX_CAISSE -->|proxy_pass /api/| API
    API -->|DATABASE_URL| DB

    %% Build details
    NGINX_STOCK -.->|FROM node:20-alpine<br/>npm ci<br/>npm run build| NGINX_STOCK
    NGINX_CAISSE -.->|FROM node:20-alpine<br/>npm ci<br/>npm run build| NGINX_CAISSE
    API -.->|FROM node:20-alpine<br/>npm ci<br/>npm run build| API

    %% Connections
    PORT_5173 -.->|FRONTEND_PORT env| NGINX_STOCK
    PORT_5174 -.->|CAISSE_PORT env| NGINX_CAISSE
    PORT_5000 -.->|API_PORT env| API
    PORT_5432 -.->|POSTGRES_PORT env| DB

    %% Styling
    classDef nginx fill:#009639,color:#fff,stroke:#007a2d
    classDef node fill:#339933,color:#fff,stroke:#267a26
    classDef db fill:#336791,color:#fff,stroke:#254f7a
    classDef browser fill:#6b7280,color:#fff,stroke:#4b5563
    classDef port fill:#f59e0b,color:#fff,stroke:#d97706
    class NGINX_STOCK,NGINX_CAISSE nginx
    class API node
    class DB db
    class BROWSER_STOCK,BROWSER_CAISSE browser
    class PORT_5173,PORT_5174,PORT_5000,PORT_5432 port
```
