// ============================================================
// mePOS — Point of Sale: Payment Service
// ============================================================
// Payment processing, receipt generation, and transaction history.

import { query, isDemoMode, demoDb } from '../database';
import { eventBus, Events } from './event.service';
import { getOrder } from './pos-order.service';
import { deductStockForPosOrder, restoreStockForPosOrder } from './pos-stock.service';

interface PosPayment {
  id: number;
  tenant_id: number;
  order_id: number;
  method: 'cash' | 'card' | 'mobile';
  amount: number;
  tip: number;
  change_given: number;
  status: 'pending' | 'completed' | 'refunded' | 'cancelled';
  processed_by: number | null;
  notes: string | null;
  created_at: Date;
}

// ── Payments ──

export async function getPayments(tenantId: number): Promise<any[]> {
  if (isDemoMode) {
    return (demoDb.pos_payments || [])
      .filter((p: any) => p.tenant_id === tenantId)
      .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
  const result = await query(
    `SELECT * FROM pos_payments WHERE tenant_id = $1 ORDER BY created_at DESC`,
    [tenantId]
  );
  return result.rows;
}

export async function processPayment(tenantId: number, data: {
  order_id: number; method: string; amount: number; tip?: number;
  change_given?: number; processed_by?: number; notes?: string;
}): Promise<any> {
  const tip = data.tip || 0;
  const changeGiven = data.change_given || 0;

  if (isDemoMode) {
    const payments = demoDb.pos_payments || [];
    const id = payments.length + 1;
    const payment: any = {
      id, tenant_id: tenantId, order_id: data.order_id,
      method: data.method, amount: data.amount, tip,
      change_given: changeGiven, status: 'completed',
      processed_by: data.processed_by || null,
      notes: data.notes || null,
      created_at: new Date(),
    };
    payments.push(payment);

    // Mark order as paid & deduct stock if not already deducted
    const order = demoDb.pos_orders?.find((o: any) => o.id === data.order_id && o.tenant_id === tenantId);
    if (order) {
      order.status = 'paid';
      await deductStockForPosOrder(tenantId, data.order_id);
      eventBus.emit(Events.POS_ORDER_STATUS_CHANGED, { tenantId, order });
    }

    return payment;
  }

  const result = await query(`
    INSERT INTO pos_payments (tenant_id, order_id, method, amount, tip, change_given, processed_by, notes)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *
  `, [tenantId, data.order_id, data.method, data.amount, tip, changeGiven, data.processed_by || null, data.notes || null]);

  // Mark order as paid
  await query(
    `UPDATE pos_orders SET status = 'paid', updated_at = NOW() WHERE id = $1 AND tenant_id = $2`,
    [data.order_id, tenantId]
  );

  await deductStockForPosOrder(tenantId, data.order_id);

  // Emit SSE event: order status changed to paid
  const updatedOrder = await getOrder(tenantId, data.order_id);
  if (updatedOrder) {
    eventBus.emit(Events.POS_ORDER_STATUS_CHANGED, { tenantId, order: updatedOrder });
  }

  return result.rows[0];
}

export async function refundPayment(tenantId: number, paymentId: number): Promise<any> {
  if (isDemoMode) {
    const payment = (demoDb.pos_payments || []).find((p: any) => p.id === paymentId && p.tenant_id === tenantId);
    if (!payment) throw new Error('Paiement non trouvé');
    if (payment.status === 'refunded') throw new Error('Paiement déjà remboursé');

    payment.status = 'refunded';
    const order = (demoDb.pos_orders || []).find((o: any) => o.id === payment.order_id && o.tenant_id === tenantId);
    if (order) {
      order.status = 'cancelled';
      await restoreStockForPosOrder(tenantId, order.id, 'refunded');
      eventBus.emit(Events.POS_ORDER_STATUS_CHANGED, { tenantId, order });
    }
    return payment;
  }

  const existing = await getPayment(tenantId, paymentId);
  if (!existing) throw new Error('Paiement non trouvé');
  if (existing.status === 'refunded') throw new Error('Paiement déjà remboursé');

  const res = await query(
    `UPDATE pos_payments SET status = 'refunded' WHERE id = $1 AND tenant_id = $2 RETURNING *`,
    [paymentId, tenantId]
  );
  await query(
    `UPDATE pos_orders SET status = 'cancelled', updated_at = NOW() WHERE id = $1 AND tenant_id = $2`,
    [existing.order_id, tenantId]
  );
  await restoreStockForPosOrder(tenantId, existing.order_id, 'refunded');

  const updatedOrder = await getOrder(tenantId, existing.order_id);
  if (updatedOrder) {
    eventBus.emit(Events.POS_ORDER_STATUS_CHANGED, { tenantId, order: updatedOrder });
  }
  return res.rows[0];
}

export async function getPayment(tenantId: number, id: number): Promise<any | null> {
  if (isDemoMode) {
    return demoDb.pos_payments?.find((p: any) => p.id === id && p.tenant_id === tenantId) || null;
  }
  const result = await query(
    `SELECT * FROM pos_payments WHERE id = $1 AND tenant_id = $2`,
    [id, tenantId]
  );
  return result.rows[0] || null;
}

export async function getPendingOrdersForPayment(tenantId: number): Promise<any[]> {
  if (isDemoMode) {
    return (demoDb.pos_orders || [])
      .filter((o: any) => o.tenant_id === tenantId && (o.status !== 'paid' && o.status !== 'cancelled'))
      .map((o: any) => ({
        ...o,
        items: (demoDb.pos_order_items || []).filter((i: any) => i.order_id === o.id),
      }))
      .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }
  const result = await query(`
    SELECT o.*, COALESCE(json_agg(oi.* ORDER BY oi.id) FILTER (WHERE oi.id IS NOT NULL), '[]') as items
    FROM pos_orders o
    LEFT JOIN pos_order_items oi ON oi.order_id = o.id AND oi.tenant_id = o.tenant_id
    WHERE o.tenant_id = $1 AND o.status NOT IN ('paid', 'cancelled')
    GROUP BY o.id ORDER BY o.created_at DESC
  `, [tenantId]);
  return result.rows;
}

// ── Receipt / Cash Register ──

export async function getRegisterSummary(tenantId: number): Promise<any> {
  if (isDemoMode) {
    const payments = (demoDb.pos_payments || []).filter((p: any) => p.tenant_id === tenantId);
    const totalSales = payments.filter((p: any) => p.status === 'completed').reduce((s: number, p: any) => s + p.amount, 0);
    const cashTotal = payments.filter((p: any) => p.method === 'cash' && p.status === 'completed').reduce((s: number, p: any) => s + p.amount, 0);
    const cardTotal = payments.filter((p: any) => p.method === 'card' && p.status === 'completed').reduce((s: number, p: any) => s + p.amount, 0);
    const mobileTotal = payments.filter((p: any) => p.method === 'mobile' && p.status === 'completed').reduce((s: number, p: any) => s + p.amount, 0);
    return { totalSales, cashTotal, cardTotal, mobileTotal, transactionCount: payments.length };
  }
  const result = await query(`
    SELECT
      COUNT(*) as transaction_count,
      COALESCE(SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END), 0) as total_sales,
      COALESCE(SUM(CASE WHEN method = 'cash' AND status = 'completed' THEN amount ELSE 0 END), 0) as cash_total,
      COALESCE(SUM(CASE WHEN method = 'card' AND status = 'completed' THEN amount ELSE 0 END), 0) as card_total,
      COALESCE(SUM(CASE WHEN method = 'mobile' AND status = 'completed' THEN amount ELSE 0 END), 0) as mobile_total
    FROM pos_payments WHERE tenant_id = $1
  `, [tenantId]);
  return result.rows[0];
}


