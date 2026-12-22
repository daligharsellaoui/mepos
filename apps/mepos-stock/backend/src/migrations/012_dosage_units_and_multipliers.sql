-- Migration 012: Culinary Units, Yield Factor, Sub-Recipes, and Mapping Dosage Multipliers

ALTER TABLE recipe_ingredients
  ADD COLUMN IF NOT EXISTS input_quantity DECIMAL(12, 4),
  ADD COLUMN IF NOT EXISTS input_unit VARCHAR(20),
  ADD COLUMN IF NOT EXISTS yield_factor DECIMAL(6, 4) NOT NULL DEFAULT 1.0000;

CREATE TABLE IF NOT EXISTS recipe_sub_recipes (
    id SERIAL PRIMARY KEY,
    tenant_id INT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    parent_recipe_id INT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    child_recipe_id INT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    quantity_needed DECIMAL(12, 4) NOT NULL DEFAULT 1.0000,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CHECK (parent_recipe_id <> child_recipe_id),
    UNIQUE(tenant_id, parent_recipe_id, child_recipe_id)
);

CREATE INDEX IF NOT EXISTS idx_recipe_sub_recipes_parent ON recipe_sub_recipes(tenant_id, parent_recipe_id);

ALTER TABLE product_mappings
  ADD COLUMN IF NOT EXISTS dosage_multiplier DECIMAL(8, 4) NOT NULL DEFAULT 1.0000,
  ADD COLUMN IF NOT EXISTS department_id INT REFERENCES departments(id) ON DELETE SET NULL;
