import { Decimal } from 'decimal.js';
import { query, isDemoMode, demoDb } from '../database';
import { calculateLossCosts, expandRecipeIngredients } from './stock.service';

export interface VarianceReportOptions {
  departmentId?: number;
  startDate?: string;
  endDate?: string;
  alertThresholdPct?: number;
}

export interface VarianceItem {
  ingredient_id: number;
  ingredient_name: string;
  unit: string;
  theoretical_qty: number;
  declared_loss_qty: number;
  inventory_adjustment_qty: number;
  unexplained_variance_qty: number;
  actual_qty: number;
  variance_pct: number;
  cost_loss: number;
  opportunity_loss: number;
  is_alert: boolean;
}

/**
 * 3.1 Theoretical vs Actual Variance Report.
 * Compares theoretical POS consumption (sale_deduction) against physical inventory adjustments
 * and declared losses, valuing missing stock via double-loss (cost + opportunity).
 */
export async function getVarianceReport(
  tenantId: number,
  options: VarianceReportOptions = {}
): Promise<{
  summary: {
    total_theoretical_cost: number;
    total_cost_loss: number;
    total_opportunity_loss: number;
    alert_count: number;
    alert_threshold_pct: number;
  };
  items: VarianceItem[];
}> {
  const thresholdPct = options.alertThresholdPct ?? 3;
  const startTs = options.startDate ? new Date(options.startDate).getTime() : null;
  const endTs = options.endDate ? new Date(options.endDate).getTime() : null;

  const theoByIng = new Map<number, Decimal>();
  const lossByIng = new Map<number, Decimal>();
  const adjByIng = new Map<number, Decimal>();
  const ingMeta = new Map<number, { name: string; unit: string; price: number }>();

  const addToMap = (map: Map<number, Decimal>, id: number, val: Decimal) => {
    map.set(id, (map.get(id) || new Decimal(0)).plus(val));
  };

  if (isDemoMode) {
    const tenantDepts = new Set(
      (demoDb.departments || [])
        .filter((d: any) => d.tenant_id === tenantId && (!options.departmentId || d.id === options.departmentId))
        .map((d: any) => d.id)
    );

    for (const ing of demoDb.ingredients || []) {
      if (ing.tenant_id === tenantId) {
        ingMeta.set(ing.id, {
          name: ing.name,
          unit: ing.unit || '',
          price: Number(ing.purchase_price_per_unit || 0),
        });
      }
    }

    for (const m of demoDb.stock_movements || []) {
      if (m.tenant_id && m.tenant_id !== tenantId) continue;
      if (!tenantDepts.has(m.department_id)) continue;

      const ts = new Date(m.created_at || Date.now()).getTime();
      if (startTs && ts < startTs) continue;
      if (endTs && ts > endTs) continue;

      const qty = new Decimal(m.quantity || 0);
      if (m.type === 'sale_deduction') {
        addToMap(theoByIng, m.ingredient_id, qty.abs());
      } else if (m.type === 'loss') {
        addToMap(lossByIng, m.ingredient_id, qty.abs());
      } else if (m.type === 'reconciliation' && String(m.reference_id || '').startsWith('count-')) {
        addToMap(adjByIng, m.ingredient_id, qty);
      }
    }

    // Also include POS reversals (cancelled/refunded) so theoretical POS consumption reflects net valid sales
    for (const m of demoDb.stock_movements || []) {
      if (m.tenant_id && m.tenant_id !== tenantId) continue;
      if (!tenantDepts.has(m.department_id)) continue;
      const ref = String(m.reference_id || '');
      if (m.type === 'reconciliation' && (ref.startsWith('pos-cancelled-') || ref.startsWith('pos-refunded-'))) {
        const current = theoByIng.get(m.ingredient_id) || new Decimal(0);
        theoByIng.set(m.ingredient_id, Decimal.max(0, current.minus(new Decimal(m.quantity || 0).abs())));
      }
    }
  } else {
    const ingRes = await query(
      `SELECT id, name, unit, purchase_price_per_unit FROM ingredients WHERE tenant_id = $1`,
      [tenantId]
    );
    for (const row of ingRes.rows) {
      ingMeta.set(row.id, {
        name: row.name,
        unit: row.unit || '',
        price: parseFloat(row.purchase_price_per_unit) || 0,
      });
    }

    const params: any[] = [tenantId];
    let where = `tenant_id = $1`;
    if (options.departmentId) {
      params.push(options.departmentId);
      where += ` AND department_id = $${params.length}`;
    }
    if (options.startDate) {
      params.push(options.startDate);
      where += ` AND created_at >= $${params.length}::timestamptz`;
    }
    if (options.endDate) {
      params.push(options.endDate);
      where += ` AND created_at <= $${params.length}::timestamptz`;
    }

    const movRes = await query(
      `SELECT ingredient_id, type, reference_id, quantity FROM stock_movements WHERE ${where}`,
      params
    );

    for (const row of movRes.rows) {
      const qty = new Decimal(row.quantity || 0);
      const ref = String(row.reference_id || '');
      if (row.type === 'sale_deduction') {
        addToMap(theoByIng, row.ingredient_id, qty.abs());
      } else if (row.type === 'loss') {
        addToMap(lossByIng, row.ingredient_id, qty.abs());
      } else if (row.type === 'reconciliation' && ref.startsWith('count-')) {
        addToMap(adjByIng, row.ingredient_id, qty);
      } else if (row.type === 'reconciliation' && (ref.startsWith('pos-cancelled-') || ref.startsWith('pos-refunded-'))) {
        const current = theoByIng.get(row.ingredient_id) || new Decimal(0);
        theoByIng.set(row.ingredient_id, Decimal.max(0, current.minus(qty.abs())));
      }
    }
  }

  const allIngIds = new Set<number>([...theoByIng.keys(), ...lossByIng.keys(), ...adjByIng.keys()]);
  const items: VarianceItem[] = [];
  let totalTheoCost = new Decimal(0);
  let totalCostLoss = new Decimal(0);
  let totalOppLoss = new Decimal(0);
  let alertCount = 0;

  for (const ingId of allIngIds) {
    const meta = ingMeta.get(ingId);
    if (!meta) continue;

    const theo = theoByIng.get(ingId) || new Decimal(0);
    const loss = lossByIng.get(ingId) || new Decimal(0);
    const adj = adjByIng.get(ingId) || new Decimal(0); // negative = missing stock discovered on count

    // Unexplained missing quantity = negative inventory adjustment
    const unexplainedMissing = adj.lessThan(0) ? adj.abs() : new Decimal(0);
    const actualQty = theo.plus(loss).plus(adj.lessThan(0) ? adj.abs() : adj.negated());

    const variancePct = theo.greaterThan(0)
      ? unexplainedMissing.dividedBy(theo).times(100).toNumber()
      : unexplainedMissing.greaterThan(0)
        ? 100
        : 0;

    const { costLoss, opportunityLoss } = unexplainedMissing.greaterThan(0)
      ? await calculateLossCosts(ingId, unexplainedMissing, tenantId)
      : { costLoss: new Decimal(0), opportunityLoss: new Decimal(0) };

    const isAlert = variancePct >= thresholdPct && unexplainedMissing.greaterThan(0);
    if (isAlert) alertCount++;

    totalTheoCost = totalTheoCost.plus(theo.times(meta.price));
    totalCostLoss = totalCostLoss.plus(costLoss);
    totalOppLoss = totalOppLoss.plus(opportunityLoss);

    items.push({
      ingredient_id: ingId,
      ingredient_name: meta.name,
      unit: meta.unit,
      theoretical_qty: theo.toDecimalPlaces(4).toNumber(),
      declared_loss_qty: loss.toDecimalPlaces(4).toNumber(),
      inventory_adjustment_qty: adj.toDecimalPlaces(4).toNumber(),
      unexplained_variance_qty: unexplainedMissing.toDecimalPlaces(4).toNumber(),
      actual_qty: Decimal.max(0, actualQty).toDecimalPlaces(4).toNumber(),
      variance_pct: Math.round(variancePct * 100) / 100,
      cost_loss: costLoss.toDecimalPlaces(2).toNumber(),
      opportunity_loss: opportunityLoss.toDecimalPlaces(2).toNumber(),
      is_alert: isAlert,
    });
  }

  items.sort((a, b) => b.opportunity_loss - a.opportunity_loss || b.cost_loss - a.cost_loss);

  return {
    summary: {
      total_theoretical_cost: totalTheoCost.toDecimalPlaces(2).toNumber(),
      total_cost_loss: totalCostLoss.toDecimalPlaces(2).toNumber(),
      total_opportunity_loss: totalOppLoss.toDecimalPlaces(2).toNumber(),
      alert_count: alertCount,
      alert_threshold_pct: thresholdPct,
    },
    items,
  };
}

/**
 * 3.2 Dynamic Food / Beverage Cost % & Margin Report.
 * Uses expanded recipe ingredients (including yield_factor & sub-recipes) and latest ingredient costs.
 */
export async function getRecipeMarginsReport(
  tenantId: number,
  targetMaxCostPct: number = 35
): Promise<{
  summary: {
    total_recipes: number;
    avg_food_cost_pct: number;
    margin_alerts_count: number;
    target_max_cost_pct: number;
  };
  recipes: Array<{
    recipe_id: number;
    name: string;
    sale_price: number;
    recipe_cost: number;
    gross_margin: number;
    food_cost_pct: number;
    is_margin_alert: boolean;
  }>;
}> {
  let recipesList: any[] = [];
  const priceMap = new Map<number, Decimal>();

  if (isDemoMode) {
    recipesList = (demoDb.recipes || []).filter((r: any) => r.tenant_id === tenantId && r.is_active !== false);
    for (const ing of demoDb.ingredients || []) {
      if (ing.tenant_id === tenantId) {
        priceMap.set(ing.id, new Decimal(ing.purchase_price_per_unit || 0));
      }
    }
    for (const ph of demoDb.ingredient_price_history || []) {
      if (ph.tenant_id === tenantId && ph.unit_price !== undefined) {
        priceMap.set(ph.ingredient_id, new Decimal(ph.unit_price));
      }
    }
  } else {
    const recRes = await query(
      `SELECT id, name, sale_price FROM recipes WHERE tenant_id = $1 AND is_active = TRUE ORDER BY name ASC`,
      [tenantId]
    );
    recipesList = recRes.rows;

    const ingRes = await query(
      `SELECT id, purchase_price_per_unit FROM ingredients WHERE tenant_id = $1`,
      [tenantId]
    );
    for (const row of ingRes.rows) {
      priceMap.set(row.id, new Decimal(row.purchase_price_per_unit || 0));
    }

    const histRes = await query(
      `SELECT DISTINCT ON (ingredient_id) ingredient_id, unit_price
       FROM ingredient_price_history
       WHERE tenant_id = $1
       ORDER BY ingredient_id, recorded_at DESC`,
      [tenantId]
    );
    for (const row of histRes.rows) {
      if (row.unit_price !== null) {
        priceMap.set(row.ingredient_id, new Decimal(row.unit_price));
      }
    }
  }

  const reportRows = [];
  let sumCostPct = 0;
  let countWithPrice = 0;
  let marginAlertsCount = 0;

  for (const r of recipesList) {
    const salePrice = new Decimal(r.sale_price || 0);
    const expanded = await expandRecipeIngredients(null, r.id, tenantId);

    let recipeCost = new Decimal(0);
    for (const item of expanded) {
      const unitCost = priceMap.get(item.ingredient_id) || new Decimal(0);
      recipeCost = recipeCost.plus(item.quantity_needed.times(unitCost));
    }

    const grossMargin = salePrice.minus(recipeCost);
    const foodCostPct = salePrice.greaterThan(0)
      ? recipeCost.dividedBy(salePrice).times(100).toNumber()
      : 0;

    const isAlert = salePrice.greaterThan(0) && foodCostPct > targetMaxCostPct;
    if (isAlert) marginAlertsCount++;
    if (salePrice.greaterThan(0)) {
      sumCostPct += foodCostPct;
      countWithPrice++;
    }

    reportRows.push({
      recipe_id: r.id,
      name: r.name,
      sale_price: salePrice.toDecimalPlaces(2).toNumber(),
      recipe_cost: recipeCost.toDecimalPlaces(2).toNumber(),
      gross_margin: grossMargin.toDecimalPlaces(2).toNumber(),
      food_cost_pct: Math.round(foodCostPct * 100) / 100,
      is_margin_alert: isAlert,
    });
  }

  reportRows.sort((a, b) => b.food_cost_pct - a.food_cost_pct);

  return {
    summary: {
      total_recipes: reportRows.length,
      avg_food_cost_pct: countWithPrice > 0 ? Math.round((sumCostPct / countWithPrice) * 100) / 100 : 0,
      margin_alerts_count: marginAlertsCount,
      target_max_cost_pct: targetMaxCostPct,
    },
    recipes: reportRows,
  };
}

/**
 * 3.3 POS Sensitive Operations Report (post-preparation cancellations & refunds).
 */
export async function getPosAnomaliesReport(tenantId: number): Promise<{
  summary: {
    cancelled_orders_count: number;
    cancelled_orders_total: number;
    refunded_payments_count: number;
    refunded_payments_total: number;
    post_prep_reversals_count: number;
  };
  cancelled_orders: any[];
  refunded_payments: any[];
}> {
  let cancelledOrders: any[] = [];
  let refundedPayments: any[] = [];
  let postPrepReversalsCount = 0;

  if (isDemoMode) {
    cancelledOrders = (demoDb.pos_orders || []).filter(
      (o: any) => o.tenant_id === tenantId && o.status === 'cancelled'
    );
    refundedPayments = (demoDb.pos_payments || []).filter(
      (p: any) => p.tenant_id === tenantId && p.status === 'refunded'
    );
    const tenantDepts = new Set(
      (demoDb.departments || []).filter((d: any) => d.tenant_id === tenantId).map((d: any) => d.id)
    );
    postPrepReversalsCount = (demoDb.stock_movements || []).filter((m: any) => {
      if (!tenantDepts.has(m.department_id)) return false;
      const ref = String(m.reference_id || '');
      return m.type === 'reconciliation' && (ref.startsWith('pos-cancelled-') || ref.startsWith('pos-refunded-'));
    }).length;
  } else {
    const cancelRes = await query(
      `SELECT id, table_id, server_id, order_type, total, notes, created_at, updated_at
       FROM pos_orders WHERE tenant_id = $1 AND status = 'cancelled' ORDER BY updated_at DESC LIMIT 100`,
      [tenantId]
    );
    cancelledOrders = cancelRes.rows;

    const refundRes = await query(
      `SELECT id, order_id, method, amount, processed_by, notes, created_at
       FROM pos_payments WHERE tenant_id = $1 AND status = 'refunded' ORDER BY created_at DESC LIMIT 100`,
      [tenantId]
    );
    refundedPayments = refundRes.rows;

    const revRes = await query(
      `SELECT COUNT(*) FROM stock_movements
       WHERE tenant_id = $1 AND type = 'reconciliation'
       AND (reference_id LIKE 'pos-cancelled-%' OR reference_id LIKE 'pos-refunded-%')`,
      [tenantId]
    );
    postPrepReversalsCount = parseInt(revRes.rows[0]?.count || '0', 10);
  }

  const cancelledTotal = cancelledOrders.reduce((s, o) => s + parseFloat(o.total || 0), 0);
  const refundedTotal = refundedPayments.reduce((s, p) => s + parseFloat(p.amount || 0), 0);

  return {
    summary: {
      cancelled_orders_count: cancelledOrders.length,
      cancelled_orders_total: Math.round(cancelledTotal * 100) / 100,
      refunded_payments_count: refundedPayments.length,
      refunded_payments_total: Math.round(refundedTotal * 100) / 100,
      post_prep_reversals_count: postPrepReversalsCount,
    },
    cancelled_orders: cancelledOrders,
    refunded_payments: refundedPayments,
  };
}
