// ============================================================
// mePOS — Point of Sale: Order Routes
// ============================================================

import { Router, Request, Response } from 'express';
import { getTenantId } from '../middleware/tenantContext';
import {
  getOrders, getOrder, createOrder, updateOrderStatus,
  addOrderItem, updateOrderItemStatus, removeOrderItem, deleteOrder,
} from '../services/pos-order.service';

const router = Router();

// ── Orders ──

router.get('/', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const status = req.query.status as string | undefined;
    const orders = await getOrders(tenantId, status);
    res.json({ status: 'success', data: orders });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const order = await getOrder(tenantId, parseInt(req.params.id, 10));
    if (!order) return res.status(404).json({ status: 'error', message: 'Commande non trouvée' });
    res.json({ status: 'success', data: order });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const order = await createOrder(tenantId, req.body);
    res.json({ status: 'success', data: order });
  } catch (err: any) {
    res.status(400).json({ status: 'error', message: err.message });
  }
});

router.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { status } = req.body;
    if (!status) return res.status(400).json({ status: 'error', message: 'Status requis' });
    const order = await updateOrderStatus(tenantId, parseInt(req.params.id, 10), status);
    res.json({ status: 'success', data: order });
  } catch (err: any) {
    const statusCode = err.message.includes('non trouvée') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: err.message });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    await deleteOrder(tenantId, parseInt(req.params.id, 10));
    res.json({ status: 'success', message: 'Commande supprimée' });
  } catch (err: any) {
    const statusCode = err.message.includes('non trouvée') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: err.message });
  }
});

// ── Order Items ──

router.post('/:orderId/items', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const orderId = parseInt(req.params.orderId, 10);
    const item = await addOrderItem(tenantId, { ...req.body, order_id: orderId });
    res.json({ status: 'success', data: item });
  } catch (err: any) {
    res.status(400).json({ status: 'error', message: err.message });
  }
});

router.patch('/items/:itemId/status', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { status } = req.body;
    if (!status) return res.status(400).json({ status: 'error', message: 'Status requis' });
    const item = await updateOrderItemStatus(tenantId, parseInt(req.params.itemId, 10), status);
    res.json({ status: 'success', data: item });
  } catch (err: any) {
    const statusCode = err.message.includes('non trouvé') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: err.message });
  }
});

router.delete('/items/:itemId', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    await removeOrderItem(tenantId, parseInt(req.params.itemId, 10));
    res.json({ status: 'success', message: 'Élément supprimé' });
  } catch (err: any) {
    const statusCode = err.message.includes('non trouvé') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: err.message });
  }
});

export default router;
