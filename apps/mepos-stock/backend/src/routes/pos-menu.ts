// ============================================================
// mePOS — Point of Sale: Menu Routes
// ============================================================

import { Router, Request, Response } from 'express';
import { getTenantId } from '../middleware/tenantContext';
import {
  getCategories, createCategory, getCategory, updateCategory,
  getMenuItems, createMenuItem, getMenuItem, updateMenuItem, deleteMenuItem,
} from '../services/pos-menu.service';
import { getMenuAvailability } from '../services/pos-stock.service';

const router = Router();

// ── Categories ──

router.get('/categories', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const categories = await getCategories(tenantId);
    res.json({ status: 'success', data: categories });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.post('/categories', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const cat = await createCategory(tenantId, req.body);
    res.json({ status: 'success', data: cat });
  } catch (err: any) {
    res.status(400).json({ status: 'error', message: err.message });
  }
});

router.get('/categories/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const cat = await getCategory(tenantId, parseInt(req.params.id, 10));
    if (!cat) return res.status(404).json({ status: 'error', message: 'Catégorie non trouvée' });
    res.json({ status: 'success', data: cat });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.put('/categories/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const cat = await updateCategory(tenantId, parseInt(req.params.id, 10), req.body);
    res.json({ status: 'success', data: cat });
  } catch (err: any) {
    const status = err.message.includes('non trouvée') ? 404 : 400;
    res.status(status).json({ status: 'error', message: err.message });
  }
});

// ── Menu Items ──

router.get('/availability', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const departmentId = req.query.department_id ? parseInt(req.query.department_id as string, 10) : undefined;
    const availability = await getMenuAvailability(tenantId, departmentId);
    res.json({ status: 'success', data: availability });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/items', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const categoryId = req.query.category_id ? parseInt(req.query.category_id as string, 10) : undefined;
    const items = await getMenuItems(tenantId, categoryId);
    res.json({ status: 'success', data: items });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.post('/items', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const item = await createMenuItem(tenantId, req.body);
    res.json({ status: 'success', data: item });
  } catch (err: any) {
    res.status(400).json({ status: 'error', message: err.message });
  }
});

router.get('/items/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const item = await getMenuItem(tenantId, parseInt(req.params.id, 10));
    if (!item) return res.status(404).json({ status: 'error', message: 'Article non trouvé' });
    res.json({ status: 'success', data: item });
  } catch (err: any) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

router.put('/items/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const item = await updateMenuItem(tenantId, parseInt(req.params.id, 10), req.body);
    res.json({ status: 'success', data: item });
  } catch (err: any) {
    const status = err.message.includes('non trouvé') ? 404 : 400;
    res.status(status).json({ status: 'error', message: err.message });
  }
});

router.delete('/items/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    await deleteMenuItem(tenantId, parseInt(req.params.id, 10));
    res.json({ status: 'success', message: 'Article supprimé' });
  } catch (err: any) {
    const status = err.message.includes('non trouvé') ? 404 : 400;
    res.status(status).json({ status: 'error', message: err.message });
  }
});

export default router;
