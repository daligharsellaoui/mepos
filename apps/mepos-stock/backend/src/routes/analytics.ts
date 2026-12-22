import { Router, Request, Response } from 'express';
import { authMiddleware } from './auth';
import { tenantContextMiddleware, getTenantId } from '../middleware/tenantContext';
import {
  getVarianceReport,
  getRecipeMarginsReport,
  getPosAnomaliesReport,
} from '../services/analytics.service';

const router = Router();

router.use(authMiddleware);
router.use(tenantContextMiddleware);

/**
 * GET /api/v1/analytics/variance
 * Theoretical vs Actual stock variance report with double-loss valuation
 */
router.get('/variance', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const departmentId = req.query.department_id ? parseInt(String(req.query.department_id), 10) : undefined;
    const startDate = req.query.startDate ? String(req.query.startDate) : undefined;
    const endDate = req.query.endDate ? String(req.query.endDate) : undefined;
    const alertThresholdPct = req.query.threshold_pct ? parseFloat(String(req.query.threshold_pct)) : undefined;

    const data = await getVarianceReport(tenantId, {
      departmentId,
      startDate,
      endDate,
      alertThresholdPct,
    });
    res.json({ status: 'success', data });
  } catch (error: any) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

/**
 * GET /api/v1/analytics/margins
 * Dynamic Food / Beverage Cost % and gross margin per recipe
 */
router.get('/margins', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const targetMaxCostPct = req.query.target_max_cost_pct ? parseFloat(String(req.query.target_max_cost_pct)) : 35;

    const data = await getRecipeMarginsReport(tenantId, targetMaxCostPct);
    res.json({ status: 'success', data });
  } catch (error: any) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

/**
 * GET /api/v1/analytics/pos-anomalies
 * Sensitive POS operations report (cancellations, refunds, post-prep stock reversals)
 */
router.get('/pos-anomalies', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const data = await getPosAnomaliesReport(tenantId);
    res.json({ status: 'success', data });
  } catch (error: any) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

export default router;
