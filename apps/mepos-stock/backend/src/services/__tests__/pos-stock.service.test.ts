import { describe, it, expect, beforeEach } from 'vitest';
import { demoDb } from '../../database';
import { createMenuItem } from '../pos-menu.service';
import { createOrder, getOrder, addOrderItem, updateOrderStatus } from '../pos-order.service';
import { processPayment, refundPayment } from '../pos-payment.service';
import { getMenuAvailability } from '../pos-stock.service';

describe('mePOS Caisse <-> mePOS Stock Native Integration (Demo Mode)', () => {
  const testTenantId = 88;
  const barDeptId = 881;
  const ingId = 8801;
  const recipeId = 8851;
  const categoryId = 8810;

  beforeEach(() => {
    demoDb.departments = demoDb.departments.filter((d: any) => d.tenant_id !== testTenantId);
    demoDb.ingredients = demoDb.ingredients.filter((i: any) => i.tenant_id !== testTenantId);
    demoDb.recipes = demoDb.recipes.filter((r: any) => r.tenant_id !== testTenantId);
    demoDb.recipe_ingredients = demoDb.recipe_ingredients.filter((ri: any) => ri.tenant_id !== testTenantId);
    demoDb.inventory_stocks = demoDb.inventory_stocks.filter((s: any) => s.department_id !== barDeptId);
    demoDb.pos_categories = demoDb.pos_categories.filter((c: any) => c.tenant_id !== testTenantId);
    demoDb.pos_menu_items = demoDb.pos_menu_items.filter((m: any) => m.tenant_id !== testTenantId);
    demoDb.pos_orders = demoDb.pos_orders.filter((o: any) => o.tenant_id !== testTenantId);
    demoDb.pos_order_items = demoDb.pos_order_items.filter((oi: any) => oi.tenant_id !== testTenantId);
    demoDb.pos_payments = demoDb.pos_payments.filter((p: any) => p.tenant_id !== testTenantId);

    demoDb.departments.push({
      id: barDeptId,
      tenant_id: testTenantId,
      name: 'Bar Lounge Test',
      stock_type: 'isolated',
    });

    demoDb.ingredients.push({
      id: ingId,
      tenant_id: testTenantId,
      name: 'Café Grain Test',
      unit: 'g',
      purchase_price_per_unit: 0.08,
      alert_threshold: 20,
    });

    demoDb.recipes.push({
      id: recipeId,
      tenant_id: testTenantId,
      name: 'Espresso Double',
      sale_price: 4.5,
      is_active: true,
    });

    demoDb.recipe_ingredients.push({
      id: 88001,
      tenant_id: testTenantId,
      recipe_id: recipeId,
      ingredient_id: ingId,
      quantity_needed: 14,
    });

    demoDb.inventory_stocks.push({
      id: 88001,
      department_id: barDeptId,
      ingredient_id: ingId,
      quantity: 56, // exactly 4 servings
    });

    demoDb.pos_categories.push({
      id: categoryId,
      tenant_id: testTenantId,
      name: 'Café',
      icon: '☕',
      sort_order: 1,
      is_active: true,
    });
  });

  it('computes real-time menu availability and deducts stock idempotently on order lifecycle', async () => {
    const menuItem = await createMenuItem(testTenantId, {
      category_id: categoryId,
      name: 'Espresso Double POS',
      price: 4.5,
      recipe_id: recipeId,
      department_id: barDeptId,
    });

    const availBefore = await getMenuAvailability(testTenantId);
    const entryBefore = availBefore.find((a) => a.menu_item_id === menuItem.id);
    expect(entryBefore).toMatchObject({ available: true, max_servings: 4 });

    const order = await createOrder(testTenantId, { order_type: 'dine-in' });
    await addOrderItem(testTenantId, {
      order_id: order.id,
      menu_item_id: menuItem.id,
      item_name: menuItem.name,
      quantity: 2,
      unit_price: 4.5,
    });

    // Moving to 'preparing' deducts 2 * 14g = 28g -> 28g remaining (2 servings left)
    await updateOrderStatus(testTenantId, order.id, 'preparing');
    const stockRow = demoDb.inventory_stocks.find(
      (s: any) => s.department_id === barDeptId && s.ingredient_id === ingId
    );
    expect(stockRow.quantity).toBe(28);

    // Paying later must NOT deduct a second time (idempotent)
    await processPayment(testTenantId, {
      order_id: order.id,
      method: 'cash',
      amount: 12,
    });
    expect(stockRow.quantity).toBe(28);

    const availAfter = await getMenuAvailability(testTenantId);
    expect(availAfter.find((a) => a.menu_item_id === menuItem.id)).toMatchObject({
      available: true,
      max_servings: 2,
    });
  });

  it('restores stock when a paid order is refunded or an order is cancelled', async () => {
    const menuItem = await createMenuItem(testTenantId, {
      category_id: categoryId,
      name: 'Espresso Refund Test',
      price: 4.5,
      recipe_id: recipeId,
      department_id: barDeptId,
    });

    const order = await createOrder(testTenantId, { order_type: 'takeaway' });
    await addOrderItem(testTenantId, {
      order_id: order.id,
      menu_item_id: menuItem.id,
      item_name: menuItem.name,
      quantity: 3,
      unit_price: 4.5,
    });

    const payment = await processPayment(testTenantId, {
      order_id: order.id,
      method: 'card',
      amount: 15,
    });

    const stockRow = demoDb.inventory_stocks.find(
      (s: any) => s.department_id === barDeptId && s.ingredient_id === ingId
    );
    expect(stockRow.quantity).toBe(14); // 56 - 42 = 14g

    await refundPayment(testTenantId, payment.id);
    expect(stockRow.quantity).toBe(56); // fully restored!
    const refreshedOrder = await getOrder(testTenantId, order.id);
    expect(refreshedOrder.status).toBe('cancelled');
    expect(refreshedOrder.stock_deducted).toBe(false);
  });
});
