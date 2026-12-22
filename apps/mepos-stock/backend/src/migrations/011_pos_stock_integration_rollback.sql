-- Rollback Migration 011: Native mePOS Caisse <-> mePOS Stock integration

DROP INDEX IF EXISTS idx_pos_menu_items_dept;
DROP INDEX IF EXISTS idx_pos_menu_items_recipe;

ALTER TABLE pos_orders
  DROP COLUMN IF EXISTS stock_deducted_at,
  DROP COLUMN IF EXISTS stock_deducted;

ALTER TABLE pos_menu_items
  DROP COLUMN IF EXISTS department_id,
  DROP COLUMN IF EXISTS recipe_id;
