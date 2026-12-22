# Plan d'Améliorations Métier — `mepos-stock` (Fichier Guide Temporaire)

> **Contexte d'exploitation :** Restaurant, café, lounge, bar avec gestion multi-stocks (Réserve centrale, Bar, Cuisine, Lounge), maîtrise des dosages/grammages, réduction du manque à gagner et **deux modes d'intégration POS** :
> 1. **Solution complète (`mepos-caisse` + `mepos-stock`)** : liaison native temps réel.
> 2. **Caisse tierce existante ("boîte noire")** : sans accès au code source et parfois sans accès à la base de données du POS client.

---

## Phase 1 — Pont universel Caisse ↔ Stock & Zéro perte de synchronisation

*Objectif : garantir la déduction exacte du stock à chaque vente, quel que soit le POS.*

- [x] **1.1 Connecteurs manquants & Mode « Boîte Noire » (CSV/XLSX/Webhook)**
  - [x] Implémenter `apps/mepos-stock/backend/src/connectors/csv.connector.ts` : surveillance de dossier, parsing CSV/XLSX des exports ventes/rapports Z avec mapping de colonnes configurable par tenant (`CSVColumnMapping`).
  - [x] Implémenter `apps/mepos-stock/backend/src/connectors/webhook.connector.ts` : validation HMAC-SHA256 et allowlist IP.
  - [x] Exporter les nouveaux connecteurs dans `apps/mepos-stock/backend/src/connectors/index.ts` et ajouter l'endpoint `POST /api/v1/sales/import-file`.
  - [ ] *(Optionnel / suite)* Ajouter un module de capture/parsing de flux d'impression ESC-POS / PDF via l'agent local pour les caisses sans export CSV ni accès BDD.

- [x] **1.2 File de rejeu pour produits non mappés (« Pending Sales Queue »)**
  - [x] Table `pending_sales_items` (`schema.ts`, migration `010_pending_sales_queue.sql` + rollback, `demoDb.pending_sales_items`).
  - [x] Dans `apps/mepos-stock/backend/src/services/sales.service.ts` et `pending-sales.service.ts` : mise en file des lignes non mappées (avec création automatique du produit `unmapped` dans `product_mappings`) et correction du blocage ticket vide en PG.
  - [x] Dans `apps/mepos-stock/backend/src/services/mapping.service.ts` : rejeu automatique des ventes en attente dès qu'un mapping passe à `mapped` ou `ignored`, + endpoints `GET /api/v1/sales/pending-queue` et `POST /api/v1/sales/replay-pending`.
  - [x] Ajouter un indicateur visuel des ventes en attente de mapping dans le frontend (`ProductMappingView.vue` / `@mepos/api-client`).

- [x] **1.3 Liaison native `mepos-caisse` ↔ `mepos-stock`**
  - [x] Ajouter `recipe_id` et `department_id` sur `pos_menu_items` (`schema.ts`, migration `011_pos_stock_integration.sql` + rollback) ainsi que `stock_deducted` sur `pos_orders`.
  - [x] Brancher `deductStockForPosOrder` (`pos-stock.service.ts`) de façon idempotente dans `pos-order.service.ts` et `pos-payment.service.ts` lors de la préparation/encaissement.
  - [x] Restituer le stock (`restoreStockForPosOrder`) en cas d'annulation de commande ou de remboursement (`POST /api/v1/pos/payments/:id/refund`).
  - [x] Exposer la disponibilité/rupture temps réel des plats/boissons (`GET /api/v1/pos/menu/availability` + `apps/mepos-caisse/src/services/api.js`).

---

## Phase 2 — Paramétrage des dosages, grammages & fiches techniques

*Objectif : refléter au gramme/centilitre près ce qui est servi au client.*

- [x] **2.1 Unités culinaires & conversions automatiques**
  - [x] Helper `unit-converter.ts` (`g`/`kg`/`mg`, `ml`/`cl`/`dl`/`L`, `pcs`) intégré à `saveRecipeIngredients` avec conversion exacte via `decimal.js` et conservation de `input_quantity` / `input_unit`.

- [x] **2.2 Facteur de perte (`yield_factor`) & Sous-recettes**
  - [x] Supporter les **sous-recettes** (`recipe_sub_recipes`, `POST /api/v1/recipes/:id/sub-recipes`) avec détection de cycles et expansion récursive dans `expandRecipeIngredients`.
  - [x] Ajouter le facteur de perte/rendement (`yield_factor`) par ingrédient dans les fiches techniques (épluchage, cuisson, évaporation).

- [x] **2.3 Profils de mapping externes avec multiplicateurs**
  - [x] Ajouter `dosage_multiplier` et `department_id` sur `product_mappings` (`migration 012`), pris en compte lors de `syncTickets` et `replayPendingSales`.

---

## Phase 3 — Réduction du manque à gagner & Contrôle anti-coulage

*Objectif : identifier immédiatement les surdosages, gaspillages, dérives de marge et fraudes.*

- [x] **3.1 Rapport d'écart Théorique vs Réel (Variance Report)**
  - [x] Service `analytics.service.ts` (`getVarianceReport`) croisant `sale_deduction`, `loss` et ajustements d'inventaire (`count-*`), avec valorisation double perte (`cost_loss` + `opportunity_loss`) et seuils d'alerte configurables (`GET /api/v1/analytics/variance`).

- [x] **3.2 Suivi dynamique du Food / Beverage Cost %**
  - [x] `getRecipeMarginsReport` (`GET /api/v1/analytics/margins`) croisant fiches techniques étendues (sous-recettes + `yield_factor`) et `ingredient_price_history`, avec alerte sous marge cible.

- [x] **3.3 Surveillance des opérations sensibles en caisse**
  - [x] `getPosAnomaliesReport` (`GET /api/v1/analytics/pos-anomalies`) traçant les annulations, remboursements et restitutions stock après préparation.

---

## Phase 4 — Pilotage des flux multi-stocks (Réserve ↔ Bar / Cuisine / Lounge)

*Objectif : fluidifier les réassorts de service et sécuriser les points de consommation.*

- [x] **4.1 Niveaux « Par Level » par département**
  - [x] Table `department_par_levels` (`migration 013`) + `par-level.service.ts` (`setParLevel`, `getParLevels`, `getReplenishmentSuggestions`, `generateReplenishmentRequests`) via `/api/v1/transfers/par-levels` et `/replenishment-*`.

- [x] **4.2 Workflow de réquisition & transfert en 2 étapes**
  - [x] `dispatchTransferRequest` (`POST /api/v1/transfers/requests/:id/dispatch`) et `confirmTransferReceipt` (`POST /api/v1/transfers/requests/:id/receive`) avec gestion des pertes/casses en transit.

- [x] **4.3 Inventaires flash fin de shift & alertes DLC (FEFO)**
  - [x] `createCountSession` supporte `session_type: 'flash'` et `ingredient_ids` pour des comptages ciblés fin de shift (complété par `GET /api/v1/batches/expiring` déjà en place).

---

## Notes d'exécution
- Branche de travail actuelle : `anis-features`
- Règle : ne jamais exécuter `git push` sans confirmation explicite.
- Ce fichier est temporaire et pourra être supprimé ou archivé une fois les phases complétées.
