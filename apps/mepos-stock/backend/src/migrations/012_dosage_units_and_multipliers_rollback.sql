-- Rollback Migration 012: Culinary Units, Yield Factor, Sub-Recipes, and Mapping Dosage Multipliers

ALTER TABLE product_mappings
  DROP COLUMN IF EXISTS department_id,
  DROP COLUMN IF EXISTS dosage_multiplier;

DROP INDEX IF EXISTS idx_recipe_sub_recipes_parent;
DROP TABLE IF EXISTS recipe_sub_recipes;

ALTER TABLE recipe_ingredients
  DROP COLUMN IF EXISTS yield_factor,
  DROP COLUMN IF EXISTS input_unit,
  DROP COLUMN IF EXISTS input_quantity;
