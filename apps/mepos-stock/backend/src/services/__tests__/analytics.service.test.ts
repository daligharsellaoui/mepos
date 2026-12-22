import { describe, it, expect, beforeEach } from 'vitest';
import { demoDb } from '../../database';
import { getVarianceReport, getRecipeMarginsReport, getPosAnomaliesReport } from '../analytics.service';

describe('Phase 3: Variance Report, Food Cost Margins & POS Anomalies (Demo Mode)', () => {
  const tid = 66;
  const deptId = 661;
  const vodkaId = 6601;
  const recipeId = 6651;

  beforeEach(() => {
    demoDb.departments = demoDb.departments.filter((d: any) => d.tenant_id !== tid);
    demoDb.ingredients = demoDb.ingredients.filter((i: any) => i.tenant_id !== tid);
    demoDb.recipes = demoDb.recipes.filter((r: any) => r.tenant_id !== tid);
    demoDb.recipe_ingredients = demoDb.recipe_ingredients.filter((ri: any) => ri.tenant_id !== tid);
    demoDb.recipe_sub_recipes = (demoDb.recipe_sub_recipes || []).filter((sr: any) => sr.tenant_id !== tid);
    demoDb.stock_movements = demoDb.stock_movements.filter((m: any) => m.department_id !== deptId);
    demoDb.ingredient_price_history = (demoDb.ingredient_price_history || []).filter((ph: any) => ph.tenant_id !== tid);
    demoDb.pos_orders = (demoDb.pos_orders || []).filter((o: any) => o.tenant_id !== tid);
    demoDb.pos_payments = (demoDb.pos_payments || []).filter((p: any) => p.tenant_id !== tid);

    demoDb.departments.push({ id: deptId, tenant_id: tid, name: 'Bar Lounge 66', stock_type: 'isolated' });
    demoDb.ingredients.push({
      id: vodkaId,
      tenant_id: tid,
      name: 'Vodka Premium',
      unit: 'L',
      purchase_price_per_unit: 40, // 40 TND / L
      alert_threshold: 2,
    });
    demoDb.recipes.push({
      id: recipeId,
      tenant_id: tid,
      name: 'Cocktail Moscow Mule',
      sale_price: 20, // 20 TND
      is_active: true,
    });
    demoDb.recipe_ingredients.push({
      id: 66001,
      tenant_id: tid,
      recipe_id: recipeId,
      ingredient_id: vodkaId,
      quantity_needed: 0.05, // 5 cl -> theoretical cost = 2.00 TND
      yield_factor: 1,
    });
  });

  it('computes theoretical vs actual variance, double-loss valuation, and alert flags', async () => {
    // 100 cocktails sold -> 5 L theoretical consumption
    demoDb.stock_movements.push(
      {
        id: 66001,
        tenant_id: tid,
        department_id: deptId,
        ingredient_id: vodkaId,
        quantity: -5,
        type: 'sale_deduction',
        reference_id: 'ticket-661',
        created_at: new Date(),
      },
      {
        id: 66002,
        tenant_id: tid,
        department_id: deptId,
        ingredient_id: vodkaId,
        quantity: -0.2,
        type: 'loss',
        reference_id: 'loss_report',
        created_at: new Date(),
      },
      {
        // Inventory count found 0.5 L missing beyond sales & declared losses -> 10% variance
        id: 66003,
        tenant_id: tid,
        department_id: deptId,
        ingredient_id: vodkaId,
        quantity: -0.5,
        type: 'reconciliation',
        reference_id: 'count-10-item-1',
        created_at: new Date(),
      }
    );

    const report = await getVarianceReport(tid, { departmentId: deptId, alertThresholdPct: 3 });
    expect(report.summary.alert_count).toBe(1);
    expect(report.items).toHaveLength(1);
    expect(report.items[0]).toMatchObject({
      ingredient_id: vodkaId,
      theoretical_qty: 5,
      declared_loss_qty: 0.2,
      unexplained_variance_qty: 0.5,
      variance_pct: 10,
      cost_loss: 20,         // 0.5 L * 40 TND
      opportunity_loss: 200, // (0.5 / 0.05) = 10 cocktails * 20 TND
      is_alert: true,
    });
  });

  it('computes dynamic Food/Beverage Cost % using latest supplier price history', async () => {
    // Supplier price increased from 40 TND/L to 160 TND/L -> 0.05 L * 160 = 8 TND (40% food cost > 35% target)
    demoDb.ingredient_price_history.push({
      id: 66001,
      tenant_id: tid,
      ingredient_id: vodkaId,
      unit_price: 160,
      recorded_at: new Date(),
    });

    const margins = await getRecipeMarginsReport(tid, 35);
    expect(margins.summary.margin_alerts_count).toBe(1);
    expect(margins.recipes[0]).toMatchObject({
      recipe_id: recipeId,
      sale_price: 20,
      recipe_cost: 8,
      gross_margin: 12,
      food_cost_pct: 40,
      is_margin_alert: true,
    });
  });

  it('summarizes cancelled orders, refunded payments, and post-prep stock reversals', async () => {
    demoDb.pos_orders.push({
      id: 6610,
      tenant_id: tid,
      status: 'cancelled',
      total: 45,
      created_at: new Date(),
      updated_at: new Date(),
    });
    demoDb.pos_payments.push({
      id: 6620,
      tenant_id: tid,
      order_id: 6610,
      method: 'cash',
      amount: 45,
      status: 'refunded',
      created_at: new Date(),
    });
    demoDb.stock_movements.push({
      id: 66009,
      tenant_id: tid,
      department_id: deptId,
      ingredient_id: vodkaId,
      quantity: 0.1,
      type: 'reconciliation',
      reference_id: 'pos-refunded-6610',
      created_at: new Date(),
    });

    const anomalies = await getPosAnomaliesReport(tid);
    expect(anomalies.summary).toEqual({
      cancelled_orders_count: 1,
      cancelled_orders_total: 45,
      refunded_payments_count: 1,
      refunded_payments_total: 45,
      post_prep_reversals_count: 1,
    });
  });
});
