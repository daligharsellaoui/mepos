// ============================================================
// mePOS — Point of Sale: Payment Routes
// ============================================================

import { Router, Request, Response } from 'express';
import { getTenantId } from '../middleware/tenantContext';
import {
  getPayments, processPayment, refundPayment, getPayment,
  getPendingOrdersForPayment, getRegisterSummary,
} from '../services/pos-payment.service';

const router = Router();

// ── Payments ──

router.get('/', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const payments = await getPayments(tenantId);
    res.json({ status: 'success', data: payments });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/pending-orders', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const orders = await getPendingOrdersForPayment(tenantId);
    res.json({ status: 'success', data: orders });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.post('/process', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const payment = await processPayment(tenantId, req.body);
    res.json({ status: 'success', data: payment });
  } catch (err: any) {
    res.status(400).json({ status: 'error', message: err.message });
  }
});

router.post('/:id/refund', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const payment = await refundPayment(tenantId, parseInt(req.params.id, 10));
    res.json({ status: 'success', data: payment });
  } catch (err: any) {
    const statusCode = err.message.includes('non trouvé') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: err.message });
  }
});

router.get('/register-summary', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const summary = await getRegisterSummary(tenantId);
    res.json({ status: 'success', data: summary });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const payment = await getPayment(tenantId, parseInt(req.params.id, 10));
    if (!payment) return res.status(404).json({ status: 'error', message: 'Paiement non trouvé' });
    res.json({ status: 'success', data: payment });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});


export default router;
