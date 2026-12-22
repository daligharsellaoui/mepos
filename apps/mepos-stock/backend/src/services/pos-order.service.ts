// ============================================================
// mePOS — Point of Sale: Order Service
// ============================================================
// Full order lifecycle: create, add items, update status, list.

import { query, isDemoMode, demoDb, getClient } from '../database';
import { eventBus, Events } from './event.service';
import { deductStockForPosOrder, restoreStockForPosOrder } from './pos-stock.service';

interface PosOrder {
  id: number;
  tenant_id: number;
  table_id: number | null;
  customer_id: number | null;
  server_id: number | null;
  status: 'open' | 'preparing' | 'ready' | 'served' | 'paid' | 'cancelled';
  order_type: 'dine-in' | 'takeaway' | 'delivery';
  guest_count: number;
  notes: string | null;
  subtotal: number;
  tax: number;
  service_charge: number;
  total: number;
  created_at: Date;
  updated_at: Date;
}

interface PosOrderItem {
  id: number;
  tenant_id: number;
  order_id: number;
  menu_item_id: number;
  item_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  notes: string | null;
  status: 'pending' | 'preparing' | 'ready' | 'served';
  created_at: Date;
}

function calcOrderTotals(items: any[], taxRate = 0.19, serviceChargePct = 0.10) {
  const subtotal = items.reduce((sum: number, i: any) => sum + (i.unit_price * i.quantity), 0);
  const tax = parseFloat((subtotal * taxRate).toFixed(3));
  const serviceCharge = parseFloat((subtotal * serviceChargePct).toFixed(3));
  const total = parseFloat((subtotal + tax + serviceCharge).toFixed(3));
  return { subtotal, tax, serviceCharge, total };
}

// ── Orders ──

export async function getOrders(tenantId: number, status?: string): Promise<any[]> {
  if (isDemoMode) {
    let orders = demoDb.pos_orders?.filter((o: any) => o.tenant_id === tenantId) || [];
    if (status) orders = orders.filter((o: any) => o.status === status);
    // Attach items
    return orders.map((o: any) => ({
      ...o,
      items: (demoDb.pos_order_items || []).filter((i: any) => i.order_id === o.id),
    }));
  }
  const statusFilter = status ? `AND o.status = '${status}'` : '';
  const result = await query(`
    SELECT o.*, COALESCE(json_agg(oi.* ORDER BY oi.id) FILTER (WHERE oi.id IS NOT NULL), '[]') as items
    FROM pos_orders o
    LEFT JOIN pos_order_items oi ON oi.order_id = o.id AND oi.tenant_id = o.tenant_id
    WHERE o.tenant_id = $1 ${statusFilter}
    GROUP BY o.id ORDER BY o.created_at DESC
  `, [tenantId]);
  return result.rows;
}

export async function getOrder(tenantId: number, id: number): Promise<any | null> {
  if (isDemoMode) {
    const order = demoDb.pos_orders?.find((o: any) => o.id === id && o.tenant_id === tenantId);
    if (!order) return null;
    return {
      ...order,
      items: (demoDb.pos_order_items || []).filter((i: any) => i.order_id === id),
    };
  }
  const result = await query(`
    SELECT o.*, COALESCE(json_agg(oi.* ORDER BY oi.id) FILTER (WHERE oi.id IS NOT NULL), '[]') as items
    FROM pos_orders o
    LEFT JOIN pos_order_items oi ON oi.order_id = o.id AND oi.tenant_id = o.tenant_id
    WHERE o.id = $1 AND o.tenant_id = $2
    GROUP BY o.id
  `, [id, tenantId]);
  return result.rows[0] || null;
}

export async function createOrder(tenantId: number, data: {
  table_id?: number; customer_id?: number; server_id?: number;
  order_type?: string; guest_count?: number; notes?: string;
}): Promise<any> {
  const orderType = data.order_type || 'dine-in';
  const guestCount = data.guest_count || 1;

  if (isDemoMode) {
    const orders = demoDb.pos_orders || [];
    const id = orders.length + 1;
    const order: any = {
      id, tenant_id: tenantId, table_id: data.table_id || null,
      customer_id: data.customer_id || null, server_id: data.server_id || null,
      status: 'open', order_type: orderType, guest_count: guestCount,
      notes: data.notes || null,
      subtotal: 0, tax: 0, service_charge: 0, total: 0,
      stock_deducted: false, stock_deducted_at: null,
      created_at: new Date(), updated_at: new Date(),
    };
    orders.push(order);
    const createdOrder = { ...order, items: [] };
    eventBus.emit(Events.POS_ORDER_CREATED, { tenantId, order: createdOrder });
    return createdOrder;
  }

  const result = await query(`
    INSERT INTO pos_orders (tenant_id, table_id, customer_id, server_id, order_type, guest_count, notes)
    VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *
  `, [tenantId, data.table_id || null, data.customer_id || null, data.server_id || null, orderType, guestCount, data.notes || null]);
  const createdOrder = { ...result.rows[0], items: [] };
  eventBus.emit(Events.POS_ORDER_CREATED, { tenantId, order: createdOrder });
  return createdOrder;
}

export async function updateOrderStatus(tenantId: number, id: number, status: string): Promise<any> {
  if (isDemoMode) {
    const order = demoDb.pos_orders?.find((o: any) => o.id === id && o.tenant_id === tenantId);
    if (!order) throw new Error('Commande non trouvée');
    order.status = status;
    if (['preparing', 'ready', 'served', 'paid'].includes(status)) {
      await deductStockForPosOrder(tenantId, id);
    } else if (status === 'cancelled') {
      await restoreStockForPosOrder(tenantId, id, 'cancelled');
    }
    eventBus.emit(Events.POS_ORDER_STATUS_CHANGED, { tenantId, order });
    return order;
  }
  const result = await query(
    `UPDATE pos_orders SET status = $1, updated_at = NOW() WHERE id = $2 AND tenant_id = $3 RETURNING *`,
    [status, id, tenantId]
  );
  if (result.rowCount === 0) throw new Error('Commande non trouvée');
  if (['preparing', 'ready', 'served', 'paid'].includes(status)) {
    await deductStockForPosOrder(tenantId, id);
  } else if (status === 'cancelled') {
    await restoreStockForPosOrder(tenantId, id, 'cancelled');
  }
  const updatedOrder = (await getOrder(tenantId, id)) || result.rows[0];
  eventBus.emit(Events.POS_ORDER_STATUS_CHANGED, { tenantId, order: updatedOrder });
  return updatedOrder;
}

// ── Order Items ──

export async function addOrderItem(tenantId: number, data: {
  order_id: number; menu_item_id: number; item_name: string;
  quantity: number; unit_price: number; notes?: string;
}): Promise<any> {
  const lineTotal = parseFloat((data.unit_price * data.quantity).toFixed(3));

  if (isDemoMode) {
    const items = demoDb.pos_order_items || [];
    const id = items.length + 1;
    const item: any = {
      id, tenant_id: tenantId, order_id: data.order_id,
      menu_item_id: data.menu_item_id, item_name: data.item_name,
      quantity: data.quantity, unit_price: data.unit_price,
      line_total: lineTotal, notes: data.notes || null,
      status: 'pending', created_at: new Date(),
    };
    items.push(item);

    // Recalculate order totals
    const orderItems = items.filter((i: any) => i.order_id === data.order_id);
    const order = demoDb.pos_orders?.find((o: any) => o.id === data.order_id);
    if (order) {
      const totals = calcOrderTotals(orderItems);
      Object.assign(order, totals);
    }
    return item;
  }

  const result = await query(`
    INSERT INTO pos_order_items (tenant_id, order_id, menu_item_id, item_name, quantity, unit_price, line_total, notes)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *
  `, [tenantId, data.order_id, data.menu_item_id, data.item_name, data.quantity, data.unit_price, lineTotal, data.notes || null]);

  // Recalculate order totals
  const itemsResult = await query(
    `SELECT * FROM pos_order_items WHERE order_id = $1 AND tenant_id = $2`,
    [data.order_id, tenantId]
  );
  const totals = calcOrderTotals(itemsResult.rows);
  await query(
    `UPDATE pos_orders SET subtotal = $1, tax = $2, service_charge = $3, total = $4, updated_at = NOW() WHERE id = $5 AND tenant_id = $6`,
    [totals.subtotal, totals.tax, totals.serviceCharge, totals.total, data.order_id, tenantId]
  );

  return result.rows[0];
}

export async function updateOrderItemStatus(tenantId: number, itemId: number, status: string): Promise<any> {
  if (isDemoMode) {
    const item = demoDb.pos_order_items?.find((i: any) => i.id === itemId && i.tenant_id === tenantId);
    if (!item) throw new Error('Élément non trouvé');
    item.status = status;
    return item;
  }
  const result = await query(
    `UPDATE pos_order_items SET status = $1 WHERE id = $2 AND tenant_id = $3 RETURNING *`,
    [status, itemId, tenantId]
  );
  if (result.rowCount === 0) throw new Error('Élément non trouvé');
  return result.rows[0];
}

export async function removeOrderItem(tenantId: number, itemId: number): Promise<void> {
  if (isDemoMode) {
    const item = demoDb.pos_order_items?.find((i: any) => i.id === itemId && i.tenant_id === tenantId);
    if (!item) throw new Error('Élément non trouvé');
    const orderId = item.order_id;

    const idx = demoDb.pos_order_items.findIndex((i: any) => i.id === itemId);
    if (idx > -1) demoDb.pos_order_items.splice(idx, 1);

    // Recalculate order totals
    const orderItems = demoDb.pos_order_items.filter((i: any) => i.order_id === orderId);
    const order = demoDb.pos_orders?.find((o: any) => o.id === orderId);
    if (order) {
      const totals = calcOrderTotals(orderItems);
      Object.assign(order, totals);
    }
    return;
  }
  // Get order_id before deleting
  const item = await query(
    `SELECT order_id FROM pos_order_items WHERE id = $1 AND tenant_id = $2`,
    [itemId, tenantId]
  );
  if (item.rowCount === 0) throw new Error('Élément non trouvé');
  const orderId = item.rows[0].order_id;

  await query(`DELETE FROM pos_order_items WHERE id = $1 AND tenant_id = $2`, [itemId, tenantId]);

  // Recalculate
  const itemsResult = await query(
    `SELECT * FROM pos_order_items WHERE order_id = $1 AND tenant_id = $2`,
    [orderId, tenantId]
  );
  const totals = calcOrderTotals(itemsResult.rows);
  await query(
    `UPDATE pos_orders SET subtotal = $1, tax = $2, service_charge = $3, total = $4, updated_at = NOW() WHERE id = $5 AND tenant_id = $6`,
    [totals.subtotal, totals.tax, totals.serviceCharge, totals.total, orderId, tenantId]
  );
}

export async function deleteOrder(tenantId: number, id: number): Promise<void> {
  if (isDemoMode) {
    // Remove items first
    const itemsFiltered = (demoDb.pos_order_items || []).filter((i: any) => i.order_id !== id);
    demoDb.pos_order_items = itemsFiltered;
    const orderIdx = demoDb.pos_orders?.findIndex((o: any) => o.id === id && o.tenant_id === tenantId) ?? -1;
    if (orderIdx === -1) throw new Error('Commande non trouvée');
    demoDb.pos_orders.splice(orderIdx, 1);
    return;
  }
  // Items cascade via FK
  const result = await query(
    `DELETE FROM pos_orders WHERE id = $1 AND tenant_id = $2`,
    [id, tenantId]
  );
  if (result.rowCount === 0) throw new Error('Commande non trouvée');
}
