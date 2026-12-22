-- Migration 011: Native mePOS Caisse <-> mePOS Stock integration

ALTER TABLE pos_menu_items
  ADD COLUMN IF NOT EXISTS recipe_id INT REFERENCES recipes(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS department_id INT REFERENCES departments(id) ON DELETE SET NULL;

ALTER TABLE pos_orders
  ADD COLUMN IF NOT EXISTS stock_deducted BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS stock_deducted_at TIMESTAMP WITH TIME ZONE;

CREATE INDEX IF NOT EXISTS idx_pos_menu_items_recipe ON pos_menu_items(tenant_id, recipe_id);
CREATE INDEX IF NOT EXISTS idx_pos_menu_items_dept ON pos_menu_items(tenant_id, department_id);
