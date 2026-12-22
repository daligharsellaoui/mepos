import { Router, Request, Response } from 'express';
import multer from 'multer';
import { authMiddleware } from './auth';
import { tenantContextMiddleware } from '../middleware/tenantContext';
import { syncTickets, getSalesStats, getSalesHistory } from '../services/sales.service';
import { getPendingSalesQueue, replayPendingSales } from '../services/pending-sales.service';
import { CSVConnector, CSVColumnMapping } from '../connectors';

const router = Router();

const salesFileUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const lower = file.originalname.toLowerCase();
    if (lower.endsWith('.csv') || lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      cb(null, true);
    } else {
      cb(new Error('Formats acceptés : CSV, XLSX, XLS'));
    }
  },
});

router.use(authMiddleware);
router.use(tenantContextMiddleware);

router.post('/sync', async (req: Request, res: Response) => {
  const { department_id, tickets, connector_type } = req.body;

  if (!department_id || !tickets || !Array.isArray(tickets)) {
    return res.status(400).json({ status: 'error', message: 'Missing department_id or tickets list' });
  }

  try {
    const result = await syncTickets(department_id, tickets, req.tenantId, connector_type || 'pos');
    res.json({
      status: 'success',
      synced_tickets_count: result.syncedTicketsCount,
      queued_pending_count: result.queuedPendingCount,
      deducted_stocks: result.deductedStocks,
      warnings: result.warnings,
      unmapped_products: result.unmappedProducts
    });
  } catch (error: any) {
    console.error('Error syncing sales ticket:', error);
    res.status(400).json({ status: 'error', message: error.message || 'Error processing sales sync' });
  }
});

/**
 * POST /api/v1/sales/import-file
 * Upload and sync a CSV/XLSX sales export or Z-report from a closed third-party POS
 */
router.post('/import-file', salesFileUpload.single('file'), async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ status: 'error', message: 'Aucun fichier fourni' });
  }

  const departmentId = parseInt(String(req.body.department_id || ''), 10);
  if (!departmentId || Number.isNaN(departmentId)) {
    return res.status(400).json({ status: 'error', message: 'department_id requis' });
  }

  try {
    let columnMapping: CSVColumnMapping | undefined;
    if (req.body.column_mapping) {
      columnMapping = typeof req.body.column_mapping === 'string'
        ? JSON.parse(req.body.column_mapping)
        : req.body.column_mapping;
    }

    const connector = new CSVConnector({
      type: 'csv',
      watchDirectory: '',
      filePattern: '*.csv',
      delimiter: req.body.delimiter ? String(req.body.delimiter) : '',
      encoding: 'utf-8',
      pollingInterval: 0,
      columnMapping,
      defaultDepartmentId: departmentId,
    });

    const tickets = connector.parseBuffer(req.file.buffer, req.file.originalname, departmentId);
    if (tickets.length === 0) {
      return res.status(400).json({ status: 'error', message: 'Aucune ligne de vente valide trouvée dans le fichier' });
    }

    const connectorType = req.body.connector_type ? String(req.body.connector_type) : 'csv_z_report';
    const result = await syncTickets(departmentId, tickets, req.tenantId, connectorType);

    res.json({
      status: 'success',
      parsed_tickets_count: tickets.length,
      synced_tickets_count: result.syncedTicketsCount,
      queued_pending_count: result.queuedPendingCount,
      deducted_stocks: result.deductedStocks,
      warnings: result.warnings,
      unmapped_products: result.unmappedProducts,
    });
  } catch (error: any) {
    console.error('Error importing sales file:', error);
    res.status(400).json({ status: 'error', message: error.message || 'Erreur lors de l\'import des ventes' });
  }
});

/**
 * GET /api/v1/sales/pending-queue
 * List unmapped sales lines waiting in the replay queue
 */
router.get('/pending-queue', async (req: Request, res: Response) => {
  try {
    const tid = req.tenantId ?? 1;
    const status = req.query.status ? String(req.query.status) : 'pending';
    const connectorType = req.query.connector_type ? String(req.query.connector_type) : undefined;
    const data = await getPendingSalesQueue(tid, { status, connectorType });
    res.json({ status: 'success', data });
  } catch (error: any) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

/**
 * POST /api/v1/sales/replay-pending
 * Replay pending sales items whose product mappings are now resolved
 */
router.post('/replay-pending', async (req: Request, res: Response) => {
  try {
    const tid = req.tenantId ?? 1;
    const { external_product_id, connector_type } = req.body || {};
    const result = await replayPendingSales(tid, {
      externalProductId: external_product_id,
      connectorType: connector_type,
    });
    res.json({ status: 'success', data: result });
  } catch (error: any) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

/**
 * GET /api/v1/sales/stats
 * Get sales statistics by date range
 */
router.get('/stats', async (req: Request, res: Response) => {
  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const startDate = req.query.startDate ? String(req.query.startDate) : getTodayString();
  const endDate = req.query.endDate ? String(req.query.endDate) : getTodayString();
  const startHour = req.query.startHour ? String(req.query.startHour) : '00:00';
  const endHour = req.query.endHour ? String(req.query.endHour) : '23:59';

  try {
    const data = await getSalesStats(startDate, endDate, startHour, endHour, req.tenantId);
    res.json({
      status: 'success',
      data: {
        total_revenue: data.totalRevenue,
        total_items_sold: data.totalItemsSold,
        items: data.items
      }
    });
  } catch (error: any) {
    console.error('Error fetching sales statistics:', error);
    res.status(500).json({ status: 'error', message: error.message || 'Error fetching sales statistics' });
  }
});

/**
 * GET /api/v1/sales/history
 * Get daily sales totals for the last 7 days
 */
router.get('/history', async (req: Request, res: Response) => {
  try {
    const data = await getSalesHistory(req.tenantId);
    res.json({ status: 'success', data });
  } catch (error: any) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

export default router;
