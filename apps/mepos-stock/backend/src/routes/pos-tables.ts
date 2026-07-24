// ============================================================
// mePOS — Point of Sale: Table Routes
// ============================================================

import { Router, Request, Response } from 'express';
import { getTenantId } from '../middleware/tenantContext';
import { getTables, getTable, createTable, updateTableStatus, getZones } from '../services/pos-table.service';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const zone = req.query.zone as string | undefined;
    const tables = await getTables(tenantId, zone);
    res.json({ status: 'success', data: tables });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/zones', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const zones = await getZones(tenantId);
    res.json({ status: 'success', data: zones });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const table = await getTable(tenantId, parseInt(req.params.id, 10));
    if (!table) return res.status(404).json({ status: 'error', message: 'Table non trouvée' });
    res.json({ status: 'success', data: table });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const table = await createTable(tenantId, req.body);
    res.json({ status: 'success', data: table });
  } catch (err: any) {
    res.status(400).json({ status: 'error', message: err.message });
  }
});

router.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { status } = req.body;
    if (!status) return res.status(400).json({ status: 'error', message: 'Status requis' });
    const table = await updateTableStatus(tenantId, parseInt(req.params.id, 10), status);
    res.json({ status: 'success', data: table });
  } catch (err: any) {
    const statusCode = err.message.includes('non trouvée') ? 404 : 400;
    res.status(statusCode).json({ status: 'error', message: err.message });
  }
});

export default router;
