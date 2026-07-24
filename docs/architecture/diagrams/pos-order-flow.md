# POS Order Processing Flow

```mermaid
sequenceDiagram
    actor Cashier
    participant Caisse as mePOS Caisse SPA
    participant API as Express API: /api/v1/pos
    participant POS_SVC as POS Services
    participant DB as PostgreSQL / Demo DB

    %% Order Creation
    Cashier->>Caisse: Select table
    Cashier->>Caisse: Browse menu, add items to cart
    Cashier->>Caisse: Click "Valider la commande"
    Caisse->>API: POST /api/v1/pos/orders<br/>{ table_id, order_type, guest_count }
    API->>POS_SVC: createOrder()
    POS_SVC->>DB: INSERT INTO pos_orders
    DB-->>POS_SVC: order { id, status: "open", total: 0 }
    API-->>Caisse: { status: "success", data: order }
    
    Caisse->>API: POST /api/v1/pos/orders/:id/items<br/>{ menu_item_id, quantity, unit_price }
    API->>POS_SVC: addOrderItem()
    POS_SVC->>POS_SVC: calcOrderTotals()<br/>subtotal + tax(19%) + service(10%)
    POS_SVC->>DB: INSERT INTO pos_order_items
    POS_SVC->>DB: UPDATE pos_orders SET total = $1
    DB-->>POS_SVC: updated order
    API-->>Caisse: { status: "success" }

    %% Kitchen Display
    Note over Caisse,DB: Kitchen Display polls orders
    Kitchen->>API: GET /api/v1/pos/orders?status=open
    API-->>Kitchen: [orders with items]
    Kitchen->>API: PATCH /api/v1/pos/orders/:id/status<br/>{ status: "preparing" }
    Kitchen->>API: PATCH /api/v1/pos/orders/:id/status<br/>{ status: "ready" }

    %% Payment
    Cashier->>Caisse: Select order, choose payment method
    Cashier->>Caisse: Enter cash amount / swipe card
    Cashier->>Caisse: Confirm payment
    Caisse->>API: POST /api/v1/pos/payments/process<br/>{ order_id, method, amount, tip }
    API->>POS_SVC: processPayment()
    POS_SVC->>DB: INSERT INTO pos_payments
    POS_SVC->>DB: UPDATE pos_orders SET status = 'paid'
    DB-->>POS_SVC: payment receipt
    API-->>Caisse: { status: "success", data: receipt }
    Caisse->>Caisse: Show receipt screen
    Cashier->>Cashier: Hand change to customer
```

```mermaid
stateDiagram-v2
    [*] --> Open: Order created
    Open --> Preparing: Kitchen starts
    Preparing --> Ready: Kitchen completes
    Ready --> Served: Server delivers
    Served --> Paid: Payment processed
    Paid --> [*]
    
    Open --> Cancelled: Order cancelled
    Preparing --> Cancelled: Order cancelled
    
    note right of Open
        Items can be added/removed
        while order is Open
    end note
    
    note right of Paid
        Payment receipt generated.
        Stock deducted if integrated.
    end note
```
