# Rapports des Changements — `mepos-stock`

> Ce document recense l'ensemble des anomalies, dettes techniques et manques fonctionnels identifiés sur la branche `anis-features`, selon le format : **Problème trouvé (X) ➔ Solution mise en place (Y)**.

---

## 1. Sécurité & Configuration Backend

### 1.1 Rate limiting désactivé
- **Problème (X) :** Dans `apps/mepos-stock/backend/src/index.ts`, `globalLimiter` et `authLimiter` étaient commentés, exposant `/api/v1/auth` aux attaques par force brute et l'API aux abus de requêtes.
- **Solution (Y) :** Réactivation de `globalLimiter` (500 requêtes / 15 min par IP) globalement et de `authLimiter` (20 tentatives / 15 min par IP) sur `/api/v1/auth`.

### 1.2 Limite de payload JSON trop permissive globalement
- **Problème (X) :** `bodyParser.json({ limit: '10mb' })` était appliqué sur toutes les routes de l'API, augmentant inutilement la surface d'exposition aux gros payloads.
- **Solution (Y) :** Limite globale abaissée à `1mb` dans `apps/mepos-stock/backend/src/index.ts`, tout en conservant `10mb` uniquement sur `/api/v1/import/products`.

### 1.3 Logs HTTP sans rotation
- **Problème (X) :** `morgan` écrivait dans `logs/access.log` via un simple `fs.createWriteStream(..., { flags: 'a' })`, faisant grossir le fichier indéfiniment en production.
- **Solution (Y) :** Installation de `rotating-file-stream` et configuration d'une rotation quotidienne et par taille (`interval: '1d'`, `size: '10M'`) dans `apps/mepos-stock/backend/src/index.ts`.

---

## 2. Qualité de code, Linter & Tests Frontend

### 2.1 ESLint bloqué par une dépendance manquante + 16 erreurs de lint
- **Problème (X) :** `npx eslint apps/mepos-stock` échouait immédiatement avec `Error: Cannot find module 'vue-eslint-parser'`. Une fois débloqué, 16 erreurs existaient (9 `prefer-const`, `@typescript-eslint/no-namespace` dans `tenantContext.ts`, `no-unsafe-function-type` dans `mappings.ts`, `no-empty-object-type` dans `agent.service.ts`, `clients` non déclaré dans `public/sw.js`, et `vue/no-use-v-if-with-v-for` dans `SuppliersView.vue`).
- **Solution (Y) :** Installation de `vue-eslint-parser` à la racine, correction automatique des 9 `prefer-const` via `--fix`, et correction ciblée des 7 erreurs restantes (0 erreur ESLint sur `apps/mepos-stock`).

### 2.2 Échecs de la suite de tests Frontend (Vitest)
- **Problème (X) :**
  1. `useOffline.test.js` et `usePolling.test.js` échouaient à l'import car `@vue/test-utils` n'était pas résolu dans `node_modules`.
  2. `auth.test.js` échouait sur `handles invalid JSON in localStorage gracefully` car `init()` dans `apps/mepos-stock/frontend/src/stores/auth.js` laissait `mepos_token` dans `localStorage` lorsque `mepos_user` était corrompu.
- **Solution (Y) :** Installation de `@vue/test-utils` en `devDependencies` à la racine et appel à `clearSession()` dans `init()` de `auth.js` si `savedUser` ou `savedToken` est absent/invalide. Résultat : **4/4 suites, 56/56 tests frontend passés**.

---

## 3. Nettoyage & Performance Frontend

### 3.1 Reliquats de vues React/TSX dans un frontend Vue 3
- **Problème (X) :** Cinq fichiers `.tsx` obsolètes (`Dashboard.tsx`, `Inventory.tsx`, `LossTracker.tsx`, `Settings.tsx`, `StockTransfer.tsx`) étaient présents en doublon avec les vues `.vue` dans `apps/mepos-stock/frontend/src/views/`.
- **Solution (Y) :** Vérification qu'aucun import ne pointait vers eux, puis suppression des 5 fichiers (vérifié par `vite build`).

### 3.2 Image statique surdimensionnée dans le bundle
- **Problème (X) :** `apps/mepos-stock/frontend/src/assets/section.png` pesait `2 447,84 kB` dans le build de production.
- **Solution (Y) :** Conversion en `section.webp` (`287,75 kB`, soit ~88 % de réduction), mise à jour de l'import dans `LandingPage.vue` et suppression de `section.png`.

---

## 4. Intégration POS Bi-Mode (Phase 1.1)

### 4.1 Connecteurs CSV/XLSX et Webhook manquants pour les caisses tierces « boîte noire »
- **Problème (X) :** `base.connector.ts` déclarait les connecteurs `csv` et `webhook` dans `BaseConnector.create()`, mais `csv.connector.ts` et `webhook.connector.ts` n'existaient pas. Impossible donc d'ingérer les exports ventes/rapports Z ou webhooks d'une caisse tierce sans accès au code ou à la base de données.
- **Solution (Y) :**
  - Création de `apps/mepos-stock/backend/src/connectors/csv.connector.ts` (surveillance de dossier, parsing CSV/XLSX, mapping de colonnes configurable `CSVColumnMapping` avec alias FR/EN, décimales virgule/point, regroupement par ticket ou génération de ticket synthétique pour rapports Z).
  - Création de `apps/mepos-stock/backend/src/connectors/webhook.connector.ts` (vérification de signature HMAC-SHA256 via `crypto.timingSafeEqual`, allowlist IP, file d'ingestion normalisée).
  - Ajout de l'endpoint `POST /api/v1/sales/import-file` dans `apps/mepos-stock/backend/src/routes/sales.ts` pour importer et synchroniser un fichier CSV/XLSX de ventes directement vers `syncTickets`.

### 4.2 Contrat `NormalizedTicketItem` et factory `BaseConnector.create()` incompatibles avec les POS externes et Vitest
- **Problème (X) :**
  1. `NormalizedTicketItem` imposait `recipe_id: number`, alors qu'une caisse externe fournit un `external_product_id` ou un nom d'article à résoudre via `product_mappings`.
  2. `BaseConnector.create()` utilisait `require('./csv.connector')` dynamiquement, ce qui échouait sous Vitest (transformateur ESM).
- **Solution (Y) :**
  - Ajout des champs optionnels `external_product_id` et `external_product_name` (et `recipe_id?`) sur `NormalizedTicketItem` dans `base.connector.ts`.
  - Ajout de `BaseConnector.register(type, ctor)` et enregistrement explicite des 4 connecteurs (`database`, `api`, `csv`, `webhook`) dans `connectors/index.ts` et `connectors/registry.ts`.
  - Ajout de 7 tests unitaires dans `apps/mepos-stock/backend/src/connectors/__tests__/connectors.test.ts` (**8/8 suites, 149/149 tests backend passés**).

### 4.3 Pertes de ventes sur produits non mappés & tickets vides bloqués (Phase 1.2)
- **Problème (X) :** Lors d'une synchronisation de ventes (`sales.service.ts`), les articles non mappés étaient simplement ignorés avec un avertissement sans jamais être rejoués après correction du mapping ; de plus, en mode PostgreSQL, un ticket dont aucun article n'était mappé insérait une ligne `sales_tickets` vide, bloquant tout re-traitement ultérieur par le contrôle d'idempotence.
- **Solution (Y) :**
  - Création de la table `pending_sales_items` (`schema.ts`, migration `010_pending_sales_queue.sql` + rollback, `demoDb.pending_sales_items`).
  - Création de `apps/mepos-stock/backend/src/services/pending-sales.service.ts` : mise en file dédupliquée des lignes non mappées, enregistrement automatique des nouveaux produits inconnus dans `product_mappings` (`unmapped`), et fonction `replayPendingSales`.
  - Mise à jour de `sales.service.ts` (report d'insertion `sales_tickets` après résolution des articles) et de `mapping.service.ts` (rejeu automatique dès qu'un mapping passe à `mapped` ou `ignored`).
  - Ajout des endpoints `GET /api/v1/sales/pending-queue` et `POST /api/v1/sales/replay-pending` dans `routes/sales.ts`, couverts par 3 tests dans `pending-sales-replay.test.ts` (**9/9 suites, 152/152 tests backend passés**).
  - Ajout de l'indicateur visuel de file de rejeu (compteur, bannière d'alerte, badge par produit et bouton « Rejouer maintenant ») dans `ProductMappingView.vue`, `stores/mappings.js` et `@mepos/api-client`.

### 4.4 Absence de liaison native entre `mepos-caisse` et `mepos-stock` (Phase 1.3)
- **Problème (X) :** Les articles du menu POS (`pos_menu_items`) n'étaient reliés ni aux fiches techniques (`recipes`) ni aux départements (`departments`), et ni `pos-order.service.ts` ni `pos-payment.service.ts` ne déclenchaient la déduction ou la restitution de stock lors des commandes, annulations ou remboursements. De plus, `mepos-caisse` n'avait aucun endpoint de disponibilité temps réel.
- **Solution (Y) :**
  - Ajout de `recipe_id` et `department_id` sur `pos_menu_items` et de `stock_deducted` / `stock_deducted_at` sur `pos_orders` (`schema.ts`, migration `011_pos_stock_integration.sql` + rollback).
  - Création de `apps/mepos-stock/backend/src/services/pos-stock.service.ts` (`deductStockForPosOrder`, `restoreStockForPosOrder`, `getMenuAvailability`).
  - Branchement idempotent dans `pos-order.service.ts` (déduction au passage `preparing`/`ready`/`served`/`paid`, restitution sur `cancelled`) et `pos-payment.service.ts` (déduction sur `processPayment`, restitution sur `refundPayment`).
  - Exposition de `GET /api/v1/pos/menu/availability` et `POST /api/v1/pos/payments/:id/refund`, câblés dans `apps/mepos-caisse/src/services/api.js` et testés dans `pos-stock.service.test.ts`.

---

## 5. Dosages, Grammages, Conversions & Sous-recettes (Phase 2)

### 5.1 Erreurs de saisie d'unités et absence de facteur de perte / sous-recettes
- **Problème (X) :** Les fiches techniques (`recipe_ingredients`) imposaient de saisir `quantity_needed` dans l'unité de stockage brute (ex. `0.007 kg` au lieu de `7 g`), ne tenaient pas compte des pertes de préparation (`yield_factor`), ne permettaient pas d'imbriquer des préparations maison (sous-recettes), et les mappings POS externes ne pouvaient pas appliquer de multiplicateur de dosage (ex. Café Double `2x` sur une recette Espresso).
- **Solution (Y) :**
  - Création de `apps/mepos-stock/backend/src/utils/unit-converter.ts` (`g`/`kg`/`mg`, `ml`/`cl`/`dl`/`L`, `pcs`) via `decimal.js`, intégré dans `saveRecipeIngredients` (`inventory.service.ts`) avec stockage de `input_quantity`, `input_unit` et `yield_factor`.
  - Création de la table `recipe_sub_recipes` (`schema.ts`, migration `012_dosage_units_and_multipliers.sql` + rollback) et de l'endpoint `POST /api/v1/recipes/:id/sub-recipes` avec détection de cycles.
  - Ajout de `expandRecipeIngredients` dans `stock.service.ts` (expansion récursive des sous-recettes + prise en compte du `yield_factor`) utilisé par `processSaleDeduction` et `pos-stock.service.ts`.
  - Ajout de `dosage_multiplier` et `department_id` sur `product_mappings` (supportés par `mapping.service.ts`, `sales.service.ts` et `pending-sales.service.ts`), vérifiés par `dosage-units-subrecipes.test.ts`.

---

## 6. Réduction du manque à gagner & Contrôle anti-coulage (Phase 3)

### 6.1 Absence de visibilité sur les écarts Théorique vs Réel, marges et anomalies POS
- **Problème (X) :** Malgré le suivi des pertes et des inventaires physiques, il n'existait aucun rapport consolidé mesurant les écarts inexpliqués entre ventes POS théoriques et stocks réels, ni de recalcul dynamique du Food/Beverage Cost % après hausse fournisseur, ni d'indicateur sur les annulations/remboursements après envoi en préparation.
- **Solution (Y) :**
  - Création de `apps/mepos-stock/backend/src/services/analytics.service.ts` et `routes/analytics.ts` (`/api/v1/analytics/variance`, `/margins`, `/pos-anomalies`), exposés dans `@mepos/api-client`.
  - Valorisation systématique des écarts d'inventaire en coût d'achat (`cost_loss`) et manque à gagner (`opportunity_loss`), détection des recettes dépassant le ratio cible (par défaut 35 %), et suivi des annulations/remboursements POS.
  - Ajout de `tenant_id` sur les mouvements Demo Mode dans `logMovement` (`stock.service.ts`) et validation via `analytics.service.test.ts`.

---

## 7. Pilotage des flux multi-stocks (Phase 4)

### 7.1 Absence de Par Levels, de validation de réception en transit et d'inventaires flash
- **Problème (X) :** Les points de consommation (Bar, Cuisine, Lounge) ne disposaient pas de niveaux cibles (`Par Level`) pour automatiser leur réassort avant service, les transferts s'exécutaient en un seul bloc sans constat d'écart/casse à la réception, et chaque inventaire physique chargeait tout le catalogue sans mode rapide fin de shift.
- **Solution (Y) :**
  - Création de `department_par_levels` et extension de `transfer_requests` / `inventory_counts` (`schema.ts`, migration `013_multi_stock_par_levels_and_transit.sql` + rollback).
  - Création de `par-level.service.ts` et des endpoints `/api/v1/transfers/par-levels`, `/replenishment-suggestions` et `/replenishment-generate`.
  - Ajout de `dispatchTransferRequest` (`in_transit`) et `confirmTransferReceipt` (`received` + enregistrement automatique des casses en transit dans `ingredient_losses`) dans `transfer.service.ts` et `routes/transfers.ts`.
  - Ajout du mode `session_type: 'flash'` avec filtrage `ingredient_ids` dans `inventory-count.service.ts` et `routes/inventory-counts.ts`, validé par `multi-stock-flow.test.ts`.

---

## 8. Interfaces Frontend dédiées (Écarts, Marges, Z-Report, Par Levels & Transit)

### 8.1 Absence d'écrans UI pour exploiter les nouveaux modules analytiques et multi-stocks
- **Problème (X) :** Les nouvelles APIs d'écarts Théorique/Réel, Food Cost %, anomalies caisse, import CSV/XLSX de rapports Z, Par Levels et réquisitions en 2 étapes n'avaient pas encore d'interface utilisateur dans le frontend Vue.
- **Solution (Y) :**
  - Création de `apps/mepos-stock/frontend/src/views/AnalyticsView.vue` (route `/app/analytics` + entrée `Écarts & Marges` dans `Sidebar.vue`) avec 4 onglets : Écarts Théo/Réel, Food Cost % & Marges, Anomalies Caisse et Import Rapport Z (CSV/XLSX/XLS).
  - Enrichissement de `apps/mepos-stock/frontend/src/views/StockTransferView.vue` avec les boutons `Expédier` / `Confirmer réception` (modale de saisie d'écart en transit) et le panneau `Niveaux Par Level & Réassort 1-Clic`.

---

## 5. Documentation & Feuille de route
- **Problème (X) :** La documentation ne reflétait plus l'état v4.1.0 ni les deux modes d'intégration POS (`mepos-caisse` natif vs caisse tierce fermée).
- **Solution (Y) :** Mise à jour de `architecture.md` et `FEATURES_v4.md`, création de `apps/mepos-stock/PLAN_AMELIORATIONS_TEMP.md` et de ce rapport `RAPPORTS_DES_CHANGEMENTS.md`.
