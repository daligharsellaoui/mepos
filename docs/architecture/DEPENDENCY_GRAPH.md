# Package Dependency Graph

```
@mepos/constants
  └── (none)

@mepos/shared-types
  └── (none)

@mepos/utils
  └── (none)

@mepos/theme
  └── (none)

@mepos/config
  └── (none)

@mepos/validation
  └── @mepos/constants

@mepos/icons
  └── (none)

@mepos/logger
  └── (none)

@mepos/auth
  └── @mepos/constants
  └── bcryptjs (peer/optional)
  └── jsonwebtoken (peer/optional)

@mepos/permissions
  └── @mepos/constants

@mepos/event-contracts
  └── @mepos/constants

@mepos/websocket
  └── (none)

@mepos/composables
  └── vue (peer)

@mepos/i18n
  └── @mepos/constants

@mepos/api-client
  └── @mepos/constants
  └── axios (peer)

@mepos/hooks
  └── @mepos/composables

@mepos/ui
  └── @mepos/icons
  └── @mepos/utils
  └── (also hosts design-system.css — merged from former @mepos/design-system)

@mepos/notifications
  └── @mepos/ui
  └── @mepos/websocket
  └── @mepos/api-client

── Applications ──

mepos-stock (apps/mepos-stock)
  └── All @mepos/* packages
  └── express, pg, bcryptjs, jsonwebtoken (backend)
  └── vue, pinia, vue-router, axios, chart.js (frontend)

mepos-caisse (apps/mepos-caisse)
  └── All @mepos/* packages
  └── vue, pinia, vue-router, axios (frontend only)
```
