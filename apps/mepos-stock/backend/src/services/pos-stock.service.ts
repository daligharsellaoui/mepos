import { Decimal } from 'decimal.js';
import { query, isDemoMode, demoDb, getClient } from '../database';
import {
  getEffectiveDepartmentId,
  processSaleDeduction,
  ensureStockRow,
  updateStockQuantity,
  logMovement,
} from './stock.service';
import { eventBus, Events } from './event.service';

export interface PosOrderStockResult {
  processed: boolean;
  reason?: string;
  deductedStocks: any[];
  warnings: string[];
}

async function resolveDefaultDepartment(tenantId: number, clientOrDb?: any): Promise<{ id: number; name: string } | null> {
  if (isDemoMode) {
    const depts = (demoDb.departments || []).filter((d: any) => d.tenant_id === tenantId);
    const chosen = depts.find((d: any) => d.stock_type === 'isolated') || depts[0];
    return chosen ? { id: chosen.id, name: chosen.name } : null;
  }

  const db = clientOrDb ? clientOrDb.query.bind(clientOrDb) : query;
  const res = await db(
    `SELECT id, name FROM departments WHERE tenant_id = $1 ORDER BY (stock_type = 'isolated') DESC, id ASC LIMIT 1`,
    [tenantId]
  );
  return res.rows[0] || null;
}

/**
 * Deduct stock automatically and idempotently for a mePOS Caisse order.
 */
export async function deductStockForPosOrder(tenantId: number, orderId: number): Promise<PosOrderStockResult> {
  if (isDemoMode) {
    const order = (demoDb.pos_orders || []).find((o: any) => o.id === orderId && o.tenant_id === tenantId);
    if (!order) return { processed: false, reason: 'order_not_found', deductedStocks: [], warnings: [] };
    if (order.stock_deducted) return { processed: false, reason: 'already_deducted', deductedStocks: [], warnings: [] };

    const orderItems = (demoDb.pos_order_items || []).filter((i: any) => i.order_id === orderId);
    if (orderItems.length === 0) return { processed: false, reason: 'no_items', deductedStocks: [], warnings: [] };

    const defaultDept = await resolveDefaultDepartment(tenantId);
    const groupedByDept = new Map<number, { deptName: string; items: any[] }>();

    for (const oi of orderItems) {
      const menuItem = (demoDb.pos_menu_items || []).find(
        (m: any) => m.id === oi.menu_item_id && m.tenant_id === tenantId
      );
      if (!menuItem?.recipe_id) continue;

      const deptId = menuItem.department_id || defaultDept?.id;
      if (!deptId) continue;

      const dept = (demoDb.departments || []).find((d: any) => d.id === deptId);
      const deptName = dept?.name || defaultDept?.name || 'POS';

      if (!groupedByDept.has(deptId)) {
        groupedByDept.set(deptId, { deptName, items: [] });
      }
      groupedByDept.get(deptId)!.items.push({
        recipe_id: menuItem.recipe_id,
        quantity: oi.quantity,
        unit_price: oi.unit_price,
      });
    }

    if (groupedByDept.size === 0) {
      return { processed: false, reason: 'no_linked_recipes', deductedStocks: [], warnings: [] };
    }

    const deductedStocks: any[] = [];
    const warnings: string[] = [];

    for (const [deptId, group] of groupedByDept.entries()) {
      const stockDeptId = await getEffectiveDepartmentId(deptId, tenantId);
      const res = await processSaleDeduction(
        null,
        deptId,
        stockDeptId,
        group.deptName,
        group.items,
        `pos-order-${orderId}`,
        tenantId,
        `pos-order-${orderId}-${tenantId}`
      );
      deductedStocks.push(...res.deductedStocks);
      warnings.push(...res.warnings);
    }

    order.stock_deducted = true;
    order.stock_deducted_at = new Date();

    eventBus.emit(Events.DATA_STOCKS_UPDATED, {
      tenantId,
      orderId,
      source: 'pos_order',
    });

    return { processed: true, deductedStocks, warnings };
  }

  const { client, release } = await getClient();
  try {
    await client.query('BEGIN');

    const orderRes = await client.query(
      `SELECT id, stock_deducted FROM pos_orders WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
      [orderId, tenantId]
    );
    if (orderRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return { processed: false, reason: 'order_not_found', deductedStocks: [], warnings: [] };
    }
    if (orderRes.rows[0].stock_deducted) {
      await client.query('ROLLBACK');
      return { processed: false, reason: 'already_deducted', deductedStocks: [], warnings: [] };
    }

    const itemsRes = await client.query(
      `SELECT oi.quantity, oi.unit_price, mi.recipe_id, mi.department_id, d.name as department_name
       FROM pos_order_items oi
       JOIN pos_menu_items mi ON mi.id = oi.menu_item_id AND mi.tenant_id = oi.tenant_id
       LEFT JOIN departments d ON d.id = mi.department_id AND d.tenant_id = mi.tenant_id
       WHERE oi.order_id = $1 AND oi.tenant_id = $2 AND mi.recipe_id IS NOT NULL`,
      [orderId, tenantId]
    );

    if (itemsRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return { processed: false, reason: 'no_linked_recipes', deductedStocks: [], warnings: [] };
    }

    const defaultDept = await resolveDefaultDepartment(tenantId, client);
    const groupedByDept = new Map<number, { deptName: string; items: any[] }>();

    for (const row of itemsRes.rows) {
      const deptId = row.department_id || defaultDept?.id;
      if (!deptId) continue;
      const deptName = row.department_name || defaultDept?.name || 'POS';

      if (!groupedByDept.has(deptId)) {
        groupedByDept.set(deptId, { deptName, items: [] });
      }
      groupedByDept.get(deptId)!.items.push({
        recipe_id: row.recipe_id,
        quantity: parseFloat(row.quantity),
        unit_price: parseFloat(row.unit_price),
      });
    }

    const deductedStocks: any[] = [];
    const warnings: string[] = [];

    for (const [deptId, group] of groupedByDept.entries()) {
      const stockDeptId = await getEffectiveDepartmentId(deptId, tenantId);
      const res = await processSaleDeduction(
        client,
        deptId,
        stockDeptId,
        group.deptName,
        group.items,
        `pos-order-${orderId}`,
        tenantId,
        `pos-order-${orderId}-${tenantId}`
      );
      deductedStocks.push(...res.deductedStocks);
      warnings.push(...res.warnings);
    }

    await client.query(
      `UPDATE pos_orders SET stock_deducted = TRUE, stock_deducted_at = CURRENT_TIMESTAMP WHERE id = $1 AND tenant_id = $2`,
      [orderId, tenantId]
    );

    await client.query('COMMIT');

    eventBus.emit(Events.DATA_STOCKS_UPDATED, {
      tenantId,
      orderId,
      source: 'pos_order',
    });

    return { processed: true, deductedStocks, warnings };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    release();
  }
}

/**
 * Restore deducted stock when a mePOS Caisse order is cancelled or refunded.
 */
export async function restoreStockForPosOrder(
  tenantId: number,
  orderId: number,
  reason: 'cancelled' | 'refunded' = 'cancelled'
): Promise<{ restored: boolean; reason?: string; restoredCount: number }> {
  if (isDemoMode) {
    const order = (demoDb.pos_orders || []).find((o: any) => o.id === orderId && o.tenant_id === tenantId);
    if (!order) return { restored: false, reason: 'order_not_found', restoredCount: 0 };
    if (!order.stock_deducted) return { restored: false, reason: 'not_deducted', restoredCount: 0 };

    const orderItems = (demoDb.pos_order_items || []).filter((i: any) => i.order_id === orderId);
    const defaultDept = await resolveDefaultDepartment(tenantId);
    let restoredCount = 0;

    for (const oi of orderItems) {
      const menuItem = (demoDb.pos_menu_items || []).find(
        (m: any) => m.id === oi.menu_item_id && m.tenant_id === tenantId
      );
      if (!menuItem?.recipe_id) continue;

      const deptId = menuItem.department_id || defaultDept?.id;
      if (!deptId) continue;

      const stockDeptId = await getEffectiveDepartmentId(deptId, tenantId);
      const recipeIngs = (demoDb.recipe_ingredients || []).filter(
        (ri: any) => ri.recipe_id === menuItem.recipe_id
      );

      for (const ri of recipeIngs) {
        const restoreQty = new Decimal(oi.quantity).times(ri.quantity_needed);
        await ensureStockRow(null, stockDeptId, ri.ingredient_id, tenantId);
        await updateStockQuantity(null, stockDeptId, ri.ingredient_id, restoreQty, tenantId);
        await logMovement(
          null,
          stockDeptId,
          ri.ingredient_id,
          restoreQty,
          'reconciliation',
          `pos-${reason}-${orderId}`,
          tenantId
        );
        restoredCount++;
      }
    }

    order.stock_deducted = false;
    order.stock_deducted_at = null;

    eventBus.emit(Events.DATA_STOCKS_UPDATED, {
      tenantId,
      orderId,
      source: 'pos_order_reversal',
    });

    return { restored: true, restoredCount };
  }

  const { client, release } = await getClient();
  try {
    await client.query('BEGIN');

    const orderRes = await client.query(
      `SELECT id, stock_deducted FROM pos_orders WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
      [orderId, tenantId]
    );
    if (orderRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return { restored: false, reason: 'order_not_found', restoredCount: 0 };
    }
    if (!orderRes.rows[0].stock_deducted) {
      await client.query('ROLLBACK');
      return { restored: false, reason: 'not_deducted', restoredCount: 0 };
    }

    const itemsRes = await client.query(
      `SELECT oi.quantity, mi.recipe_id, mi.department_id
       FROM pos_order_items oi
       JOIN pos_menu_items mi ON mi.id = oi.menu_item_id AND mi.tenant_id = oi.tenant_id
       WHERE oi.order_id = $1 AND oi.tenant_id = $2 AND mi.recipe_id IS NOT NULL`,
      [orderId, tenantId]
    );

    const defaultDept = await resolveDefaultDepartment(tenantId, client);
    let restoredCount = 0;

    for (const row of itemsRes.rows) {
      const deptId = row.department_id || defaultDept?.id;
      if (!deptId) continue;

      const stockDeptId = await getEffectiveDepartmentId(deptId, tenantId);
      const ingRes = await client.query(
        `SELECT ingredient_id, quantity_needed FROM recipe_ingredients WHERE recipe_id = $1 AND tenant_id = $2`,
        [row.recipe_id, tenantId]
      );

      for (const ri of ingRes.rows) {
        const restoreQty = new Decimal(row.quantity).times(ri.quantity_needed);
        await ensureStockRow(client, stockDeptId, ri.ingredient_id, tenantId);
        await updateStockQuantity(client, stockDeptId, ri.ingredient_id, restoreQty, tenantId);
        await logMovement(
          client,
          stockDeptId,
          ri.ingredient_id,
          restoreQty,
          'reconciliation',
          `pos-${reason}-${orderId}`,
          tenantId
        );
        restoredCount++;
      }
    }

    await client.query(
      `UPDATE pos_orders SET stock_deducted = FALSE, stock_deducted_at = NULL WHERE id = $1 AND tenant_id = $2`,
      [orderId, tenantId]
    );

    await client.query('COMMIT');

    eventBus.emit(Events.DATA_STOCKS_UPDATED, {
      tenantId,
      orderId,
      source: 'pos_order_reversal',
    });

    return { restored: true, restoredCount };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    release();
  }
}

/**
 * Compute real-time stock availability (available + max_servings) for all active POS menu items.
 */
export async function getMenuAvailability(tenantId: number, fallbackDepartmentId?: number): Promise<any[]> {
  if (isDemoMode) {
    const items = (demoDb.pos_menu_items || []).filter((i: any) => i.tenant_id === tenantId && i.is_active);
    const defaultDept = await resolveDefaultDepartment(tenantId);

    const results = [];
    for (const item of items) {
      if (!item.recipe_id) {
        results.push({ menu_item_id: item.id, name: item.name, recipe_id: null, available: true, max_servings: null });
        continue;
      }

      const deptId = item.department_id || fallbackDepartmentId || defaultDept?.id;
      const stockDeptId = deptId ? await getEffectiveDepartmentId(deptId, tenantId) : undefined;
      const recipeIngs = (demoDb.recipe_ingredients || []).filter((ri: any) => ri.recipe_id === item.recipe_id);

      if (recipeIngs.length === 0 || !stockDeptId) {
        results.push({ menu_item_id: item.id, name: item.name, recipe_id: item.recipe_id, department_id: deptId || null, available: true, max_servings: null });
        continue;
      }

      let maxServings = Infinity;
      const missingIngredients: string[] = [];

      for (const ri of recipeIngs) {
        const needed = Number(ri.quantity_needed) || 0;
        if (needed <= 0) continue;
        const stockRow = (demoDb.inventory_stocks || []).find(
          (s: any) => s.department_id === stockDeptId && s.ingredient_id === ri.ingredient_id
        );
        const availableQty = Number(stockRow?.quantity || 0);
        const servings = Math.floor(availableQty / needed);
        if (servings < maxServings) maxServings = servings;
        if (servings <= 0) {
          const ing = (demoDb.ingredients || []).find((i: any) => i.id === ri.ingredient_id);
          if (ing) missingIngredients.push(ing.name);
        }
      }

      const safeMax = Number.isFinite(maxServings) ? maxServings : null;
      results.push({
        menu_item_id: item.id,
        name: item.name,
        recipe_id: item.recipe_id,
        department_id: deptId,
        available: safeMax === null ? true : safeMax > 0,
        max_servings: safeMax,
        missing_ingredients: missingIngredients,
      });
    }
    return results;
  }

  const defaultDept = await resolveDefaultDepartment(tenantId);
  const itemsRes = await query(
    `SELECT id, name, recipe_id, department_id FROM pos_menu_items WHERE tenant_id = $1 AND is_active = TRUE ORDER BY sort_order ASC`,
    [tenantId]
  );

  const results = [];
  for (const item of itemsRes.rows) {
    if (!item.recipe_id) {
      results.push({ menu_item_id: item.id, name: item.name, recipe_id: null, available: true, max_servings: null });
      continue;
    }

    const deptId = item.department_id || fallbackDepartmentId || defaultDept?.id;
    const stockDeptId = deptId ? await getEffectiveDepartmentId(deptId, tenantId) : undefined;
    if (!stockDeptId) {
      results.push({ menu_item_id: item.id, name: item.name, recipe_id: item.recipe_id, department_id: null, available: true, max_servings: null });
      continue;
    }

    const ingsRes = await query(
      `SELECT ri.quantity_needed, i.name as ingredient_name, COALESCE(s.quantity, 0) as stock_qty
       FROM recipe_ingredients ri
       JOIN ingredients i ON i.id = ri.ingredient_id
       LEFT JOIN inventory_stocks s ON s.ingredient_id = ri.ingredient_id AND s.department_id = $2 AND s.tenant_id = $1
       WHERE ri.recipe_id = $3 AND ri.tenant_id = $1`,
      [tenantId, stockDeptId, item.recipe_id]
    );

    if (ingsRes.rows.length === 0) {
      results.push({ menu_item_id: item.id, name: item.name, recipe_id: item.recipe_id, department_id: deptId, available: true, max_servings: null });
      continue;
    }

    let maxServings = Infinity;
    const missingIngredients: string[] = [];

    for (const row of ingsRes.rows) {
      const needed = parseFloat(row.quantity_needed) || 0;
      if (needed <= 0) continue;
      const availableQty = parseFloat(row.stock_qty) || 0;
      const servings = Math.floor(availableQty / needed);
      if (servings < maxServings) maxServings = servings;
      if (servings <= 0) missingIngredients.push(row.ingredient_name);
    }

    const safeMax = Number.isFinite(maxServings) ? maxServings : null;
    results.push({
      menu_item_id: item.id,
      name: item.name,
      recipe_id: item.recipe_id,
      department_id: deptId,
      available: safeMax === null ? true : safeMax > 0,
      max_servings: safeMax,
      missing_ingredients: missingIngredients,
    });
  }

  return results;
}
