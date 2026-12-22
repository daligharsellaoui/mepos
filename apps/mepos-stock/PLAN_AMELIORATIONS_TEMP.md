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

- [ ] **2.1 Unités culinaires & conversions automatiques**
  - Permettre le stockage en unité d'achat (`bouteille 1L`, `sac 1kg`, `carton`) et la saisie en fiche technique en `g`, `kg`, `ml`, `cl`, `L`, `pcs` avec conversion exacte via `decimal.js`.

- [ ] **2.2 Variantes, Modificateurs & Sous-recettes**
  - Gérer les variantes/tailles (ex. *Café simple 7g / Double 14g*, *Dose 4cl / 6cl*, *Chicha normale / spéciale*) et les modificateurs POS (`+ supplément`, `sans alcool`, `+ shot`).
  - Supporter les **sous-recettes** (préparations maison fabriquées en lot et consommées par plusieurs articles).
  - Ajouter un facteur de perte/rendement (`yield_factor`) par ingrédient dans les fiches techniques (épluchage, cuisson, évaporation).

- [ ] **2.3 Profils de mapping externes avec multiplicateurs**
  - Permettre à un mapping externe (`product_mappings`) de pointer vers une recette + un facteur de dosage (ex. `1.5x`) et un département cible (Bar, Cuisine, Lounge).

---

## Phase 3 — Réduction du manque à gagner & Contrôle anti-coulage

*Objectif : identifier immédiatement les surdosages, gaspillages, dérives de marge et fraudes.*

- [ ] **3.1 Rapport d'écart Théorique vs Réel (Variance Report)**
  - Croiser à chaque clôture d'inventaire (`inventory-count.service.ts`) :
    - `Conso Réelle = Stock Début + Entrées/Transferts - Stock Fin - Pertes déclarées`
    - `Conso Théorique = Ventes POS (tickets + pos_orders) × Fiches techniques`
  - Valoriser l'écart en coût matière (`cost_loss`) et manque à gagner (`opportunity_loss`) via `calculateLossCosts`.
  - Déclencher des alertes automatiques au-delà d'un seuil d'écart configurable (ex. > 3 % sur alcools, café, viandes, tabac).

- [ ] **3.2 Suivi dynamique du Food / Beverage Cost %**
  - Croiser `ingredient_price_history` avec `recipes.sale_price` pour calculer la marge brute en temps réel par article.
  - Alerter le gérant dès qu'une hausse prix fournisseur fait passer un produit sous la marge cible.

- [ ] **3.3 Surveillance des opérations sensibles en caisse**
  - Tracer et corréler au stock les annulations *après* envoi en cuisine/bar, les offerts/remises (`complimentary`) et les réouvertures de tickets.

---

## Phase 4 — Pilotage des flux multi-stocks (Réserve ↔ Bar / Cuisine / Lounge)

*Objectif : fluidifier les réassorts de service et sécuriser les points de consommation.*

- [ ] **4.1 Niveaux « Par Level » par département**
  - Définir un stock min/max propre à chaque département (Bar, Cuisine, Lounge) indépendamment de la Réserve Centrale.
  - Générer en 1 clic le bon de réapprovisionnement interne avant le service.

- [ ] **4.2 Workflow de réquisition & transfert en 2 étapes**
  - Demande du département → Validation/Sortie Réserve → Confirmation de réception (avec gestion d'écart/casse en transit) dans `transfer.service.ts`.

- [ ] **4.3 Inventaires flash fin de shift & alertes DLC (FEFO)**
  - Mode comptage rapide sur tablette/mobile ciblé sur les produits sensibles d'un shift (bouteilles entamées au poids/cl, fûts, café, chicha).
  - Relier les alertes de péremption aux lots (`batches`).

---

## Notes d'exécution
- Branche de travail actuelle : `anis-features`
- Règle : ne jamais exécuter `git push` sans confirmation explicite.
- Ce fichier est temporaire et pourra être supprimé ou archivé une fois les phases complétées.
