# Stock Flows

## Loss Management Flow

```mermaid
graph TB
    subgraph "📉 Loss Reporting"
        LOSS[Staff reports loss]
        LOSS --> FORM{Loss form}
        FORM --> INGREDIENT[Select ingredient]
        FORM --> QTY[Enter quantity]
        FORM --> REASON[Select reason<br/>spoilage · prep_error<br/>overproduction · theft<br/>customer_complaint · counting_adjustment]
        FORM --> SUBMIT[Submit loss]
    end

    subgraph "⚙️ Backend Processing"
        SUBMIT --> API[POST /api/v1/losses]
        API --> LOSS_SVC[Loss Service]
        LOSS_SVC --> CALC[Calculate costs<br/>cost_loss = qty × unit_price<br/>opportunity_loss = cost_loss × 2.5]
        LOSS_SVC --> STOCK[Create stock movement<br/>type: 'loss', quantity: -qty]
        LOSS_SVC --> EVENT[Emit LOSS_DECLARED event]
        EVENT --> NOTIF[Notification created<br/>priority: high]
        EVENT --> JOURNAL[Activity journal entry]
        EVENT --> SSE[SSE broadcast<br/>DATA_LOSS_CREATED]
    end

    subgraph "📊 Frontend"
        SSE --> DASHBOARD[Dashboard updates<br/>real-time metrics]
        NOTIF --> BELL[Notification bell<br/>shows alert]
    end
```

## Transfer Workflow (Two-Step Approval)

```mermaid
stateDiagram-v2
    [*] --> Draft: Request initiated
    Draft --> Pending: Submit request
    
    Pending --> Approved: Manager approves
    Pending --> Rejected: Manager rejects
    
    Approved --> Completed: Stock transferred
    Approved --> Cancelled: Request cancelled
    
    Rejected --> [*]
    Completed --> [*]
    Cancelled --> [*]
    
    note right of Pending
        Inventory held in source department.
        Cannot be transferred elsewhere.
    end note
    
    note right of Approved
        Stock deducted from source.
        Stock added to destination.
        Stock movement created.
    end note
```

```mermaid
sequenceDiagram
    participant Staff as Staff (Cook)
    participant StockUI as Stock Frontend
    participant API as API
    participant TransferSvc as Transfer Service
    participant DB as Database
    participant Manager as Manager

    Staff->>StockUI: Request transfer<br/>Ingredient X, Qty 5kg<br/>Central → Cuisine
    StockUI->>API: POST /api/v1/transfers
    API->>TransferSvc: createTransfer()
    TransferSvc->>DB: INSERT transfer_requests<br/>status: 'pending'
    DB-->>TransferSvc: transfer request
    API-->>StockUI: { status: "success" }
    StockUI-->>Manager: Transfer pending notification

    Manager->>StockUI: Approve transfer
    StockUI->>API: PATCH /api/v1/transfers/:id/approve
    API->>TransferSvc: approveTransfer()
    TransferSvc->>TransferSvc: Validate stock availability
    TransferSvc->>DB: UPDATE transfer_requests<br/>status: 'approved'
    TransferSvc->>DB: INSERT stock_movements<br/>(transfer_out: -5kg from Central)<br/>(transfer_in: +5kg to Cuisine)
    TransferSvc->>DB: UPDATE inventory_stocks<br/>Adjust quantities
    API-->>StockUI: { status: "success" }
```

## Recipe Costing Engine

```mermaid
graph LR
    subgraph "📋 Recipe Definition"
        RECIPE[Recipe: Classic Burger<br/>Sale Price: 14.50 TND]
        INGR1[Ingredient: Pain Burger<br/>1 pcs × 0.65 TND]
        INGR2[Ingredient: Viande Hachée<br/>0.15 kg × 18.50 TND/kg]
        INGR3[Ingredient: Cheddar<br/>0.025 kg × 24.00 TND/kg]
        INGR4[Ingredient: Salade · Tomate · Oignon · Cornichon<br/>0.085 kg blended cost]
    end

    RECIPE --> INGR1
    RECIPE --> INGR2
    RECIPE --> INGR3
    RECIPE --> INGR4

    subgraph "💰 Cost Calculation"
        CALC[Cost Calculator]
        INGR1 --> CALC
        INGR2 --> CALC
        INGR3 --> CALC
        INGR4 --> CALC
        CALC --> COST[Total Cost: 4.82 TND]
        CALC --> MARGIN[Gross Margin: 9.68 TND<br/>Margin %: 66.8%]
    end
```

## Forecast Engine (7-Day Moving Average)

```mermaid
graph TB
    subgraph "📈 Forecast Engine"
        direction TB

        subgraph "Input Data (90 days)"
            SALES[Sales Tickets<br/>~10,000 records]
            RECIPES[Recipe Definitions<br/>Ingredient quantities]
        end

        subgraph "Aggregation"
            DAILY[Aggregate by day<br/>Per recipe]
            WEIGHT[Apply day-of-week weights<br/>Weekend × 2.5x]
        end

        subgraph "Calculation"
            MA7[7-Day Moving Average<br/>Forecast = avg of last 7 days<br/>× day-of-week factor]
            PROJECTION[Project 14 days forward<br/>Per recipe]
        end

        subgraph "Ingredient Forecast"
            ING_CALC[Multiply by recipe quantities<br/>Sum across recipes<br/>Add 10% safety buffer]
        end

        subgraph "Output"
            FORECAST_TABLE[(forecast_cache table)]
            API_OUT[GET /api/v1/forecast]
        end
    end

    SALES --> DAILY
    RECIPES --> ING_CALC
    DAILY --> WEIGHT
    WEIGHT --> MA7
    MA7 --> PROJECTION
    PROJECTION --> ING_CALC
    ING_CALC --> FORECAST_TABLE
    FORECAST_TABLE --> API_OUT
```
