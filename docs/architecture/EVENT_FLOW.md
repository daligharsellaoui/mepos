# Event Flow Architecture

## Event Bus Pattern

The mePOS Platform uses a Node.js `EventEmitter` as the backbone for all business events.

```
                  ┌──────────────────────┐
                  │    Event Bus          │
                  │  (EventEmitter)       │
                  │  maxListeners: 100    │
                  └──┬───────────────────┘
                     │
        ┌────────────┼────────────┬──────────────┐
        ▼            ▼            ▼              ▼
  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐
  │Notif     │ │Activity  │ │ SSE      │ │ Business     │
  │Dispatcher│ │Journal   │ │Broadcast │ │ Logic        │
  └──────────┘ └──────────┘ └──────────┘ └──────────────┘
```

## Event Categories

### Inventory Events
```
INGREDIENT_CREATED    → ingredient.created
INGREDIENT_UPDATED    → ingredient.updated
STOCK_ADJUSTED        → stock.adjusted
STOCK_LOW             → stock.low (dedup_key: stock_low:{tenant}:ingredient:{id}:dept:{id})
STOCK_OUT             → stock.out
STOCK_CRITICAL        → stock.critical
STOCK_RECOVERED       → stock.recovered (deactivates low/out/critical)
```

### Transfer Events
```
TRANSFER_REQUESTED    → transfer.requested
TRANSFER_APPROVED     → transfer.approved
TRANSFER_REJECTED     → transfer.rejected
TRANSFER_COMPLETED    → transfer.completed
```

### Purchase Order Events
```
PURCHASE_ORDER_CREATED    → purchase.order.created
PURCHASE_ORDER_SUBMITTED  → purchase.order.submitted
PURCHASE_ORDER_APPROVED   → purchase.order.approved
PURCHASE_ORDER_REJECTED   → purchase.order.rejected
PURCHASE_ORDER_CANCELLED  → purchase.order.cancelled
PURCHASE_ORDER_CLOSED     → purchase.order.closed
```

### SSE Data Events (Frontend Refresh)
```
DATA_STOCKS_UPDATED       → data:stocks_updated
DATA_LOSS_CREATED         → data:loss_created
DATA_INGREDIENT_UPDATED   → data:ingredient_updated
DATA_RECIPE_UPDATED       → data:recipe_updated
DATA_DEPARTMENT_UPDATED   → data:department_updated
```

## Notification Deduplication

```
createNotification()
  │
  ├─ Build dedup_key: "{event_type}:{tenant}:{entity_type}:{entity_id}"
  ├─ Check: EXISTS active notification with same dedup_key?
  │     ├─ YES → return existing (no duplicate)
  │     └─ NO  → INSERT new notification
  │
  └─ On recovery events (STOCK_RECOVERED):
       └─ deactivateNotificationsByDedupKey("stock_{event}:{tenant}:{entity}")
```

## SSE Real-time Stream

```
Client connects: GET /api/v1/notifications/stream?token=<jwt>
  ↓
Server registers client in tenant-scoped Map
  ↓
Server sends: data: {"type":"connected","message":"Connexion établie."}
  ↓
On notification:created:
  Server broadcasts to matching clients:
  ├─ assigned_to matches user ID
  ├─ OR minRole <= user's role
  └─ Payload: { type: "notification", notification, unreadCount }
```
