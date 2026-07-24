// ============================================================
// mePOS — Point of Sale: Customer Routes
// ============================================================

import { Router, Request, Response } from 'express';
import { getTenantId } from '../middleware/tenantContext';
import {
  getCustomers, getCustomer, createCustomer,
} from '../services/pos-customer.service';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const search = req.query.search as string | undefined;
    const customers = await getCustomers(tenantId, search);
    res.json({ status: 'success', data: customers });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const customer = await getCustomer(tenantId, parseInt(req.params.id, 10));
    if (!customer) return res.status(404).json({ status: 'error', message: 'Client non trouvé' });
    res.json({ status: 'success', data: customer });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const customer = await createCustomer(tenantId, req.body);
    res.json({ status: 'success', data: customer });
  } catch (err: any) {
    res.status(400).json({ status: 'error', message: err.message });
  }
});

export default router;
