import { describe, it, expect, beforeEach } from 'vitest';
import { demoDb } from '../../database';
import { convertQuantity } from '../../utils/unit-converter';
import { saveRecipeIngredients, saveRecipeSubRecipes } from '../inventory.service';
import { createMapping } from '../mapping.service';
import { syncTickets } from '../sales.service';

describe('Phase 2: Culinary Units, Yield Factor, Sub-Recipes & Dosage Multipliers', () => {
  const tid = 77;
  const deptId = 771;
  const coffeeIngId = 7701; // stored in kg
  const milkIngId = 7702;   // stored in L
  const syrupRecipeId = 7750; // sub-recipe
  const latteRecipeId = 7751; // parent recipe

  beforeEach(() => {
    demoDb.departments = demoDb.departments.filter((d: any) => d.tenant_id !== tid);
    demoDb.ingredients = demoDb.ingredients.filter((i: any) => i.tenant_id !== tid);
    demoDb.recipes = demoDb.recipes.filter((r: any) => r.tenant_id !== tid);
    demoDb.recipe_ingredients = demoDb.recipe_ingredients.filter((ri: any) => ri.tenant_id !== tid);
    demoDb.recipe_sub_recipes = (demoDb.recipe_sub_recipes || []).filter((sr: any) => sr.tenant_id !== tid);
    demoDb.inventory_stocks = demoDb.inventory_stocks.filter((s: any) => s.department_id !== deptId);
    demoDb.sales_tickets = demoDb.sales_tickets.filter((t: any) => t.tenant_id !== tid);
    demoDb.sales_ticket_items = demoDb.sales_ticket_items.filter((ti: any) => ti.recipe_id !== latteRecipeId);
    demoDb.product_mappings = demoDb.product_mappings.filter((m: any) => m.tenant_id !== tid);

    demoDb.departments.push({ id: deptId, tenant_id: tid, name: 'Bar Test Phase 2', stock_type: 'isolated' });

    demoDb.ingredients.push(
      { id: coffeeIngId, tenant_id: tid, name: 'Café Grain', unit: 'kg', purchase_price_per_unit: 30, alert_threshold: 1 },
      { id: milkIngId, tenant_id: tid, name: 'Lait', unit: 'L', purchase_price_per_unit: 1.5, alert_threshold: 2 }
    );

    demoDb.recipes.push(
      { id: syrupRecipeId, tenant_id: tid, name: 'Base Espresso', sale_price: 0, is_active: true },
      { id: latteRecipeId, tenant_id: tid, name: 'Latte Vanille', sale_price: 7, is_active: true }
    );

    demoDb.inventory_stocks.push(
      { id: 77001, department_id: deptId, ingredient_id: coffeeIngId, quantity: 10 }, // 10 kg
      { id: 77002, department_id: deptId, ingredient_id: milkIngId, quantity: 20 }    // 20 L
    );
  });

  it('converts culinary units accurately and rejects incompatible families', () => {
    expect(convertQuantity(250, 'g', 'kg').toNumber()).toBe(0.25);
    expect(convertQuantity(20, 'cl', 'L').toNumber()).toBe(0.2);
    expect(convertQuantity(1.5, 'L', 'ml').toNumber()).toBe(1500);
    expect(() => convertQuantity(100, 'g', 'L')).toThrow(/Unités incompatibles/);
  });

  it('saves recipe ingredients with unit conversion & yield_factor and detects sub-recipe cycles', async () => {
    // 10 g coffee with yield_factor = 0.8 -> effective consumption = 0.01 / 0.8 = 0.0125 kg
    await saveRecipeIngredients(
      syrupRecipeId,
      [{ ingredient_id: coffeeIngId, quantity_needed: 10, unit: 'g', yield_factor: 0.8 }],
      tid
    );

    const saved = demoDb.recipe_ingredients.find((ri: any) => ri.recipe_id === syrupRecipeId);
    expect(saved.quantity_needed).toBeCloseTo(0.01, 6);
    expect(saved.input_quantity).toBe(10);
    expect(saved.input_unit).toBe('g');
    expect(saved.yield_factor).toBe(0.8);

    // 25 cl milk for Latte (0.25 L) + 1x Base Espresso sub-recipe
    await saveRecipeIngredients(
      latteRecipeId,
      [{ ingredient_id: milkIngId, quantity_needed: 25, unit: 'cl', yield_factor: 1 }],
      tid
    );
    await saveRecipeSubRecipes(latteRecipeId, [{ child_recipe_id: syrupRecipeId, quantity_needed: 1 }], tid);

    // Self or cyclic sub-recipe must be rejected
    await expect(
      saveRecipeSubRecipes(syrupRecipeId, [{ child_recipe_id: latteRecipeId, quantity_needed: 1 }], tid)
    ).rejects.toThrow(/circulaire/i);
  });

  it('applies dosage_multiplier from external POS mapping, sub-recipes, and yield_factor on sale sync', async () => {
    await saveRecipeIngredients(
      syrupRecipeId,
      [{ ingredient_id: coffeeIngId, quantity_needed: 10, unit: 'g', yield_factor: 0.8 }], // 0.0125 kg effective
      tid
    );
    await saveRecipeIngredients(
      latteRecipeId,
      [{ ingredient_id: milkIngId, quantity_needed: 20, unit: 'cl', yield_factor: 1 }], // 0.2 L
      tid
    );
    await saveRecipeSubRecipes(latteRecipeId, [{ child_recipe_id: syrupRecipeId, quantity_needed: 1 }], tid);

    // External POS product "Grand Latte Double" = 2x dosage of Latte Vanille
    await createMapping(tid, {
      connector_type: 'pos',
      external_product_id: 'EXT-LATTE-XL',
      external_product_name: 'Grand Latte Double',
      mepos_product_id: latteRecipeId,
      mapping_status: 'mapped',
      confidence: 100,
      dosage_multiplier: 2,
      department_id: deptId,
    });

    await syncTickets(
      deptId,
      [
        {
          external_ticket_id: 'T-P2-1',
          ticket_date: '2026-12-22T20:00:00Z',
          total_amount: 28,
          items: [{ external_product_id: 'EXT-LATTE-XL', quantity: 2, unit_price: 14 }],
        },
      ],
      tid,
      'pos'
    );

    // 2 sold * dosage 2 = 4x recipe -> coffee: 4 * 0.0125 = 0.05 kg (9.95 left); milk: 4 * 0.2 = 0.8 L (19.2 left)
    const coffeeStock = demoDb.inventory_stocks.find(
      (s: any) => s.department_id === deptId && s.ingredient_id === coffeeIngId
    );
    const milkStock = demoDb.inventory_stocks.find(
      (s: any) => s.department_id === deptId && s.ingredient_id === milkIngId
    );

    expect(coffeeStock.quantity).toBeCloseTo(9.95, 4);
    expect(milkStock.quantity).toBeCloseTo(19.2, 4);
  });
});
