import { Router, Request, Response } from 'express';
import { authMiddleware } from './auth';
import { tenantContextMiddleware, getTenantId } from '../middleware/tenantContext';
import {
  executeTransfer,
  createTransferRequest,
  approveTransferRequest,
  rejectTransferRequest,
  dispatchTransferRequest,
  confirmTransferReceipt,
  getTransferRequests,
} from '../services/transfer.service';
import {
  setParLevel,
  getParLevels,
  getReplenishmentSuggestions,
  generateReplenishmentRequests,
} from '../services/par-level.service';

const router = Router();

router.use(authMiddleware);
router.use(tenantContextMiddleware);

function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: any) => {
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Authentification requise.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ status: 'error', message: 'Accès refusé. Rôle insuffisant.' });
    }
    next();
  };
}

router.post('/', async (req: Request, res: Response) => {
  const { source_department_id, destination_department_id, ingredient_id, quantity } = req.body;

  if (!source_department_id || !destination_department_id || !ingredient_id || !quantity) {
    return res.status(400).json({ status: 'error', message: 'Missing required fields' });
  }

  if (source_department_id === destination_department_id) {
    return res.status(400).json({ status: 'error', message: 'Source and destination departments must be different' });
  }

  try {
    const transfer = await executeTransfer(
      parseInt(source_department_id, 10),
      parseInt(destination_department_id, 10),
      parseInt(ingredient_id, 10),
      parseFloat(quantity),
      req.tenantId
    );

    res.json({
      status: 'success',
      message: 'Stock transferred successfully',
      transfer
    });
  } catch (error: any) {
    console.error('Error during transfer:', error);
    res.status(400).json({ status: 'error', message: error.message || 'Error during stock transfer' });
  }
});

/**
 * GET /api/v1/transfers/requests
 * List all transfer requests
 */
router.get('/requests', async (req: Request, res: Response) => {
  try {
    const data = await getTransferRequests(req.tenantId);
    res.json({ status: 'success', data });
  } catch (error: any) {
    console.error('Error fetching transfer requests:', error);
    res.status(500).json({ status: 'error', message: error.message || 'Error fetching transfer requests' });
  }
});

/**
 * POST /api/v1/transfers/requests
 * Create a new transfer request
 */
router.post('/requests', async (req: Request, res: Response) => {
  const { source_department_id, destination_department_id, ingredient_id, quantity, requested_by } = req.body;

  if (!source_department_id || !destination_department_id || !ingredient_id || !quantity) {
    return res.status(400).json({ status: 'error', message: 'Missing required fields' });
  }

  try {
    const data = await createTransferRequest(
      parseInt(source_department_id, 10),
      parseInt(destination_department_id, 10),
      parseInt(ingredient_id, 10),
      parseFloat(quantity),
      requested_by ? parseInt(requested_by, 10) : null,
      req.tenantId
    );
    res.json({ status: 'success', data });
  } catch (error: any) {
    console.error('Error creating transfer request:', error);
    res.status(500).json({ status: 'error', message: error.message || 'Error creating transfer request' });
  }
});

/**
 * POST /api/v1/transfers/requests/:id/dispatch
 * Step 1 of 2-step requisition: dispatch from source warehouse (status -> in_transit)
 */
router.post('/requests/:id/dispatch', requireRole('admin', 'manager'), async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const data = await dispatchTransferRequest(parseInt(req.params.id, 10), req.user?.id || null, tenantId);
    res.json({ status: 'success', data });
  } catch (error: any) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

/**
 * POST /api/v1/transfers/requests/:id/receive
 * Step 2 of 2-step requisition: confirm receipt and record any transit breakage/loss
 */
router.post('/requests/:id/receive', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { received_quantity, notes } = req.body || {};
    const parsedQty = received_quantity !== undefined ? parseFloat(String(received_quantity)) : undefined;
    const data = await confirmTransferReceipt(
      parseInt(req.params.id, 10),
      req.user?.id || null,
      parsedQty,
      notes,
      tenantId
    );
    res.json({ status: 'success', data });
  } catch (error: any) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

/**
 * GET /api/v1/transfers/par-levels
 */
router.get('/par-levels', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const deptId = req.query.department_id ? parseInt(String(req.query.department_id), 10) : undefined;
    const data = await getParLevels(tenantId, deptId);
    res.json({ status: 'success', data });
  } catch (error: any) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

/**
 * POST /api/v1/transfers/par-levels
 */
router.post('/par-levels', requireRole('admin', 'manager'), async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { department_id, ingredient_id, min_quantity, par_quantity } = req.body;
    if (!department_id || !ingredient_id || min_quantity === undefined || par_quantity === undefined) {
      return res.status(400).json({ status: 'error', message: 'Champs obligatoires manquants' });
    }
    const data = await setParLevel(tenantId, {
      department_id: parseInt(department_id, 10),
      ingredient_id: parseInt(ingredient_id, 10),
      min_quantity: parseFloat(min_quantity),
      par_quantity: parseFloat(par_quantity),
    });
    res.json({ status: 'success', data });
  } catch (error: any) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

/**
 * GET /api/v1/transfers/replenishment-suggestions
 */
router.get('/replenishment-suggestions', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const destId = parseInt(String(req.query.department_id || ''), 10);
    if (!destId) return res.status(400).json({ status: 'error', message: 'department_id requis' });
    const srcId = req.query.source_department_id ? parseInt(String(req.query.source_department_id), 10) : undefined;
    const includeBelowPar = req.query.include_below_par === 'true';
    const data = await getReplenishmentSuggestions(tenantId, destId, srcId, includeBelowPar);
    res.json({ status: 'success', data });
  } catch (error: any) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

/**
 * POST /api/v1/transfers/replenishment-generate
 */
router.post('/replenishment-generate', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { department_id, source_department_id, include_below_par } = req.body;
    if (!department_id) return res.status(400).json({ status: 'error', message: 'department_id requis' });
    const data = await generateReplenishmentRequests(
      tenantId,
      parseInt(department_id, 10),
      source_department_id ? parseInt(source_department_id, 10) : undefined,
      req.user?.id || null,
      Boolean(include_below_par)
    );
    res.json({ status: 'success', data });
  } catch (error: any) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

/**
 * POST /api/v1/transfers/requests/:id/validate
 * Approve and execute a transfer request
 */
router.post('/requests/:id/validate', requireRole('admin', 'manager'), async (req: Request, res: Response) => {
  const { id } = req.params;
  const { validated_by } = req.body;

  try {
    const data = await approveTransferRequest(
      parseInt(id, 10),
      validated_by ? parseInt(validated_by, 10) : null,
      req.tenantId
    );
    res.json({ status: 'success', message: 'Request approved and stock transferred successfully', data });
  } catch (error: any) {
    console.error('Error validating request:', error);
    res.status(400).json({ status: 'error', message: error.message || 'Error validating transfer request' });
  }
});

/**
 * POST /api/v1/transfers/requests/:id/reject
 * Reject a transfer request
 */
router.post('/requests/:id/reject', requireRole('admin', 'manager'), async (req: Request, res: Response) => {
  const { id } = req.params;
  const { validated_by } = req.body;

  try {
    const data = await rejectTransferRequest(
      parseInt(id, 10),
      validated_by ? parseInt(validated_by, 10) : null,
      req.tenantId
    );
    res.json({ status: 'success', message: 'Transfer request rejected', data });
  } catch (error: any) {
    console.error('Error rejecting request:', error);
    res.status(500).json({ status: 'error', message: error.message || 'Error rejecting transfer request' });
  }
});

export default router;
