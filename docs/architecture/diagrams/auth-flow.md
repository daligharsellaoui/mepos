# Authentication Flow

```mermaid
sequenceDiagram
    actor User
    participant Frontend as Vue SPA
    participant API as Express API
    participant AuthService as Auth Service
    participant DB as PostgreSQL / Demo DB

    User->>Frontend: Enter credentials
    Frontend->>Frontend: Validate form (email, password)
    Frontend->>API: POST /api/v1/auth/login
    API->>AuthService: authenticateUser(username, password)
    AuthService->>DB: SELECT * FROM users WHERE username = $1
    DB-->>AuthService: user row (with password_hash)
    AuthService->>AuthService: compare password with bcrypt hash
    AuthService->>AuthService: signToken({ id, tenantId, role, username })
    AuthService-->>API: { user, token }
    API-->>Frontend: { status: "success", data: { user, token } }
    Frontend->>Frontend: localStorage.setItem("mepos_token", token)
    Frontend->>Frontend: localStorage.setItem("mepos_user", JSON.stringify(user))
    Frontend->>Frontend: Redirect to dashboard
    User->>Frontend: Sees dashboard

    Note over Frontend,API: Every Subsequent Request

    Frontend->>Frontend: Axios interceptor reads token
    Frontend->>API: GET /api/v1/sales (Authorization: Bearer <token>)
    API->>API: authMiddleware: verifyToken(token)
    API->>API: tenantContextMiddleware: extract tenantId
    API->>AuthService: getUserPermissions(tenantId, userId)
    API-->>Frontend: Protected resource response
```

```mermaid
graph TB
    subgraph "🔐 Auth Middleware Chain"
        REQ[Incoming Request] --> AUTH_MW
    
        AUTH_MW[authMiddleware<br/>1. Extract token from Header]
        AUTH_MW --> CHECK_TOKEN{Token present?}
        CHECK_TOKEN -->|No| 401[HTTP 401 Unauthorized]
        CHECK_TOKEN -->|Yes| VERIFY[verifyToken(token)]
        VERIFY --> CHECK_VALID{Valid JWT?}
        CHECK_VALID -->|No| 401
        CHECK_VALID -->|Yes| EXTRACT[Extract payload<br/>id · tenantId · role · username]
        EXTRACT --> ATTACH[Attach to req.user]
        ATTACH --> TENANT_MW

        TENANT_MW[tenantContextMiddleware]
        TENANT_MW --> CHECK_ROLE{User role?}
        CHECK_ROLE -->|platform_admin| PLATFORM[req.tenantId = null<br/>Super admin access]
        CHECK_ROLE -->|admin/manager/cook| TENANT[req.tenantId = user.tenantId<br/>Scoped to tenant]
        CHECK_ROLE -->|no role| 403[HTTP 403 Forbidden]
        PLATFORM --> NEXT[→ Route Handler]
        TENANT --> NEXT
    end
```
