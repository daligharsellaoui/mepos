# Multi-Tenant Data Isolation

```mermaid
graph TB
    subgraph "🏢 Tenant 1 — Burger House Tunis"
        USERS1[Users: ahmed · sami · youssef]
        DEPTS1[Departments: Central · Cuisine · Chambre Froide]
        INGREDIENTS1[Ingredients: 20 items]
        RECIPES1[Recipes: 8 burgers/sides]
        POS1[POS: Categories · Menu · Tables · Customers]
    end

    subgraph "🏢 Tenant 2 — Pizza Roma"
        USERS2[Users: marco · luigi]
        DEPTS2[Departments: Cuisine · Stock]
        INGREDIENTS2[Ingredients: 15 items]
        RECIPES2[Recipes: 6 pizzas/pasta]
        POS2[POS: Categories · Menu · Tables · Customers]
    end

    subgraph "🗄️ PostgreSQL — mepos_stock_db"
        direction TB
        TENANTS[(tenants table)]
        
        subgraph "Tenant 1 Data<br/>tenant_id = 1"
            T1_USERS[users WHERE tenant_id = 1]
            T1_DEPTS[departments WHERE tenant_id = 1]
            T1_INGS[ingredients WHERE tenant_id = 1]
            T1_RECIPES[recipes WHERE tenant_id = 1]
            T1_POS[pos_categories WHERE tenant_id = 1]
        end

        subgraph "Tenant 2 Data<br/>tenant_id = 2"
            T2_USERS[users WHERE tenant_id = 2]
            T2_DEPTS[departments WHERE tenant_id = 2]
            T2_INGS[ingredients WHERE tenant_id = 2]
            T2_RECIPES[recipes WHERE tenant_id = 2]
            T2_POS[pos_categories WHERE tenant_id = 2]
        end
    end

    TENANTS --> T1_USERS
    TENANTS --> T2_USERS

    %% Queries
    QUERY1[SELECT * FROM ingredients<br/>WHERE tenant_id = 1] --> T1_INGS
    QUERY2[SELECT * FROM ingredients<br/>WHERE tenant_id = 2] --> T2_INGS
```

```mermaid
sequenceDiagram
    participant User as Staff User (tenant_id=1)
    participant MW as TenantContext Middleware
    participant Service as Business Service
    participant DB as Database

    User->>MW: Request with JWT (tenant_id=1)
    MW->>MW: Extract tenantId = 1
    MW->>MW: Inject req.tenantId = 1
    MW->>Service: Call with tenantId
    
    Service->>DB: SELECT * FROM ingredients<br/>WHERE tenant_id = $1<br/>[tenantId = 1]
    DB-->>Service: Only Tenant 1's ingredients
    
    Service->>DB: INSERT INTO ingredients<br/>(tenant_id, name, ...)<br/>VALUES ($1, ...)<br/>[tenantId = 1]
    DB-->>Service: Row tagged with tenant_id=1

    Note over Service,DB: Tenant 2 staff CANNOT see<br/>Tenant 1's data — ever.
```
