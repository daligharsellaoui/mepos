# Request-Response Lifecycle

```mermaid
sequenceDiagram
    actor User as Browser / Client
    participant Nginx as Nginx Reverse Proxy
    participant Express as Express API
    participant Helmet as Helmet Security
    participant Cors as CORS
    participant Morgan as Morgan Logger
    participant AuthMW as Auth Middleware
    participant TenantMW as Tenant Context
    participant Router as Route Handler
    participant Service as Business Service
    participant DB as PostgreSQL / Demo DB

    User->>Nginx: HTTP Request<br/>GET /api/v1/orders
    Nginx->>Express: proxy_pass :5000
    
    Express->>Helmet: Secure headers
    Express->>Cors: Check origin, methods, headers
    Express->>Morgan: Log request method + URL
    
    Express->>AuthMW: Extract & verify JWT
    AuthMW->>AuthMW: verifyToken(authorization)
    AuthMW-->>Express: Attach req.user { id, tenantId, role }
    
    Express->>TenantMW: Extract tenant context
    TenantMW->>TenantMW: req.tenantId = user.tenantId
    
    Express->>Router: Forward to route handler
    Router->>Service: Call service function(tenantId, params)
    
    alt PostgreSQL Mode
        Service->>DB: SQL Query (parameterized)
        DB-->>Service: Result rows
    else Demo Mode
        Service->>Service: Operate on demoDb arrays
        Service->>Service: Filter by tenantId
    end
    
    Service-->>Router: Business result
    Router-->>Express: JSON Response
    
    Express-->>User: { status, data, message }
```

```mermaid
graph TB
    subgraph "📥 Request Pipeline"
        REQ[HTTP Request] --> NGINX
    
        subgraph "🛡️ Security Layer"
            NGINX[Nginx<br/>Static files + Proxy]
            NGINX --> H[Helmet<br/>Security headers]
            H --> C[CORS<br/>Origin check]
            C --> RATE[Rate Limiter<br/>Optional]
        end

        subgraph "📝 Logging Layer"
            RATE --> MORGAN[Morgan<br/>HTTP Logger]
        end

        subgraph "🔐 Auth Layer"
            MORGAN --> AUTH_MW[authMiddleware<br/>JWT verification]
            AUTH_MW --> TENANT_MW[tenantContextMiddleware<br/>Tenant isolation]
        end

        subgraph "🎯 Route Layer"
            TENANT_MW --> ROUTER{Router}
            ROUTER -->|GET /api/v1/sales| SALES[salesRouter]
            ROUTER -->|GET /api/v1/pos/orders| POS[posRouter]
            ROUTER -->|POST /api/v1/auth/login| AUTH[authRouter]
            ROUTER -->|etc| OTHER[Other Routes]
        end

        subgraph "⚙️ Service Layer"
            SALES --> SALES_SVC[Sales Service]
            POS --> POS_SVC[POS Service]
            AUTH --> AUTH_SVC[Auth Service]
            SALES_SVC --> |Query| DB
            POS_SVC --> |Query| DB
        end

        subgraph "💾 Data Layer"
            DB((PostgreSQL<br/>or Demo Mode))
        end

        subgraph "📤 Response Pipeline"
            DB --> RESP[JSON Response<br/>{ status, data, message }]
        end
    end
```
