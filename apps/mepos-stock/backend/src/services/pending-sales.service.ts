import { query, isDemoMode, demoDb, getClient } from '../database';
import { getEffectiveDepartmentId, processSaleDeduction } from './stock.service';
import { eventBus, Events } from './event.service';

export interface QueuePendingItemInput {
  tenantId: number;
  departmentId: number;
  connectorType: string;
  externalTicketId: string;
  ticketDate: Date | string;
  externalProductId: string;
  externalProductName?: string;
  quantity: number;
  unitPrice: number;
  quantityServed?: number;
}

export interface ReplayResult {
  replayedCount: number;
  ignoredCount: number;
  remainingPendingCount: number;
  deductedStocks: any[];
  warnings: string[];
}

/**
 * Ensure an unmapped POS product is visible in product_mappings so managers can map it.
 */
export async function ensureUnmappedProductRecord(
  tenantId: number,
  connectorType: string,
  externalProductId: string,
  externalProductName?: string
): Promise<void> {
  if (!externalProductId) return;

  if (isDemoMode) {
    if (!demoDb.product_mappings) demoDb.product_mappings = [];
    const exists = demoDb.product_mappings.some(
      (m: any) =>
        m.tenant_id === tenantId &&
        m.connector_type === connectorType &&
        m.external_product_id === externalProductId
    );
    if (!exists) {
      demoDb.product_mappings.push({
        id: demoDb.product_mappings.length + 1,
        tenant_id: tenantId,
        connector_type: connectorType,
        external_product_id: externalProductId,
        external_product_code: externalProductId,
        external_product_name: externalProductName || externalProductId,
        mepos_product_id: null,
        mapping_status: 'unmapped',
        confidence: 0,
        created_at: new Date(),
        updated_at: new Date(),
      });
    }
    return;
  }

  await query(
    `INSERT INTO product_mappings (tenant_id, connector_type, external_product_id, external_product_code, external_product_name, mapping_status, confidence)
     VALUES ($1, $2, $3, $4, $5, 'unmapped', 0)
     ON CONFLICT (tenant_id, connector_type, external_product_id) DO NOTHING`,
    [tenantId, connectorType, externalProductId, externalProductId, externalProductName || externalProductId]
  );
}

/**
 * Queue an unmapped sales line item for automatic replay once mapped.
 */
export async function queuePendingSalesItem(input: QueuePendingItemInput): Promise<void> {
  const ticketDate = input.ticketDate instanceof Date ? input.ticketDate : new Date(input.ticketDate || Date.now());

  await ensureUnmappedProductRecord(
    input.tenantId,
    input.connectorType,
    input.externalProductId,
    input.externalProductName
  );

  if (isDemoMode) {
    if (!demoDb.pending_sales_items) demoDb.pending_sales_items = [];
    const exists = demoDb.pending_sales_items.some(
      (p: any) =>
        p.tenant_id === input.tenantId &&
        p.department_id === input.departmentId &&
        p.external_ticket_id === input.externalTicketId &&
        p.external_product_id === input.externalProductId
    );
    if (exists) return;

    demoDb.pending_sales_items.push({
      id: demoDb.pending_sales_items.length + 1,
      tenant_id: input.tenantId,
      department_id: input.departmentId,
      connector_type: input.connectorType,
      external_ticket_id: input.externalTicketId,
      ticket_date: ticketDate,
      external_product_id: input.externalProductId,
      external_product_name: input.externalProductName || null,
      quantity: input.quantity,
      unit_price: input.unitPrice || 0,
      quantity_served: input.quantityServed ?? null,
      status: 'pending',
      replayed_at: null,
      created_at: new Date(),
    });
    return;
  }

  await query(
    `INSERT INTO pending_sales_items
       (tenant_id, department_id, connector_type, external_ticket_id, ticket_date, external_product_id, external_product_name, quantity, unit_price, quantity_served, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending')
     ON CONFLICT (tenant_id, department_id, external_ticket_id, external_product_id) DO NOTHING`,
    [
      input.tenantId,
      input.departmentId,
      input.connectorType,
      input.externalTicketId,
      ticketDate,
      input.externalProductId,
      input.externalProductName || null,
      input.quantity,
      input.unitPrice || 0,
      input.quantityServed ?? null,
    ]
  );
}

/**
 * List pending/replayed/ignored items and aggregate pending quantities by external product.
 */
export async function getPendingSalesQueue(
  tenantId: number,
  filters: { status?: string; connectorType?: string } = {}
): Promise<{ items: any[]; summaryByProduct: any[]; totalPendingCount: number }> {
  const status = filters.status || 'pending';

  if (isDemoMode) {
    let items = (demoDb.pending_sales_items || []).filter(
      (p: any) => p.tenant_id === tenantId && p.status === status
    );
    if (filters.connectorType) {
      items = items.filter((p: any) => p.connector_type === filters.connectorType);
    }

    const summaryMap = new Map<string, any>();
    for (const item of items) {
      const key = `${item.connector_type}::${item.external_product_id}`;
      if (!summaryMap.has(key)) {
        summaryMap.set(key, {
          connector_type: item.connector_type,
          external_product_id: item.external_product_id,
          external_product_name: item.external_product_name || item.external_product_id,
          pending_lines: 0,
          total_quantity: 0,
        });
      }
      const entry = summaryMap.get(key)!;
      entry.pending_lines += 1;
      entry.total_quantity += Number(item.quantity);
    }

    const totalPendingCount = (demoDb.pending_sales_items || []).filter(
      (p: any) => p.tenant_id === tenantId && p.status === 'pending'
    ).length;

    return {
      items,
      summaryByProduct: Array.from(summaryMap.values()),
      totalPendingCount,
    };
  }

  const params: any[] = [tenantId, status];
  let sql = `SELECT * FROM pending_sales_items WHERE tenant_id = $1 AND status = $2`;
  if (filters.connectorType) {
    sql += ` AND connector_type = $3`;
    params.push(filters.connectorType);
  }
  sql += ` ORDER BY ticket_date ASC, id ASC`;

  const res = await query(sql, params);
  const items = res.rows;

  const summaryMap = new Map<string, any>();
  for (const item of items) {
    const key = `${item.connector_type}::${item.external_product_id}`;
    if (!summaryMap.has(key)) {
      summaryMap.set(key, {
        connector_type: item.connector_type,
        external_product_id: item.external_product_id,
        external_product_name: item.external_product_name || item.external_product_id,
        pending_lines: 0,
        total_quantity: 0,
      });
    }
    const entry = summaryMap.get(key)!;
    entry.pending_lines += 1;
    entry.total_quantity += parseFloat(item.quantity);
  }

  const countRes = await query(
    `SELECT COUNT(*) FROM pending_sales_items WHERE tenant_id = $1 AND status = 'pending'`,
    [tenantId]
  );

  return {
    items,
    summaryByProduct: Array.from(summaryMap.values()),
    totalPendingCount: parseInt(countRes.rows[0]?.count || '0', 10),
  };
}

/**
 * Replay pending sales items whose product mappings are now mapped or ignored.
 */
export async function replayPendingSales(
  tenantId: number,
  options: { externalProductId?: string; connectorType?: string } = {}
): Promise<ReplayResult> {
  const deductedStocks: any[] = [];
  const warnings: string[] = [];
  let replayedCount = 0;
  let ignoredCount = 0;

  if (isDemoMode) {
    const pendingItems = (demoDb.pending_sales_items || []).filter((p: any) => {
      if (p.tenant_id !== tenantId || p.status !== 'pending') return false;
      if (options.externalProductId && p.external_product_id !== options.externalProductId) return false;
      if (options.connectorType && p.connector_type !== options.connectorType) return false;
      return true;
    });

    const mappedGroups = new Map<string, { departmentId: number; externalTicketId: string; ticketDate: any; connectorType: string; items: any[] }>();

    for (const item of pendingItems) {
      const mapping = (demoDb.product_mappings || []).find(
        (m: any) =>
          m.tenant_id === tenantId &&
          m.connector_type === item.connector_type &&
          m.external_product_id === item.external_product_id
      );

      if (!mapping) continue;

      if (mapping.mapping_status === 'ignored') {
        item.status = 'ignored';
        item.replayed_at = new Date();
        ignoredCount++;
        continue;
      }

      if (mapping.mapping_status === 'mapped' && mapping.mepos_product_id) {
        const targetDeptId = mapping.department_id || item.department_id;
        const groupKey = `${targetDeptId}::${item.external_ticket_id}`;
        if (!mappedGroups.has(groupKey)) {
          mappedGroups.set(groupKey, {
            departmentId: targetDeptId,
            externalTicketId: item.external_ticket_id,
            ticketDate: item.ticket_date,
            connectorType: item.connector_type,
            items: [],
          });
        }
        mappedGroups.get(groupKey)!.items.push({
          pendingItem: item,
          recipeId: mapping.mepos_product_id,
          dosageMultiplier: Number(mapping.dosage_multiplier) > 0 ? Number(mapping.dosage_multiplier) : 1,
        });
      }
    }

    for (const group of mappedGroups.values()) {
      const department = demoDb.departments.find((d: any) => d.id === group.departmentId);
      if (!department) continue;

      const stockDeptId = await getEffectiveDepartmentId(group.departmentId, tenantId);

      let ticket = demoDb.sales_tickets.find(
        (t: any) =>
          t.department_id === group.departmentId &&
          t.external_ticket_id === group.externalTicketId &&
          t.tenant_id === tenantId
      );

      const groupAmount = group.items.reduce(
        (sum, entry) => sum + Number(entry.pendingItem.quantity) * Number(entry.pendingItem.unit_price),
        0
      );

      if (!ticket) {
        ticket = {
          id: demoDb.sales_tickets.length + 1,
          external_ticket_id: group.externalTicketId,
          department_id: group.departmentId,
          ticket_date: new Date(group.ticketDate),
          total_amount: groupAmount,
          tenant_id: tenantId,
        };
        demoDb.sales_tickets.push(ticket);
      } else {
        ticket.total_amount = Number(ticket.total_amount || 0) + groupAmount;
      }

      const deductionItems = group.items.map(({ pendingItem, recipeId, dosageMultiplier }) => {
        demoDb.sales_ticket_items.push({
          id: demoDb.sales_ticket_items.length + 1,
          sales_ticket_id: ticket.id,
          recipe_id: recipeId,
          quantity: pendingItem.quantity,
          unit_price: pendingItem.unit_price,
        });
        return {
          recipe_id: recipeId,
          quantity: pendingItem.quantity,
          unit_price: pendingItem.unit_price,
          dosage_multiplier: dosageMultiplier,
          ...(pendingItem.quantity_served !== null && pendingItem.quantity_served !== undefined
            ? { quantity_served: pendingItem.quantity_served }
            : {}),
        };
      });

      const res = await processSaleDeduction(
        null,
        group.departmentId,
        stockDeptId,
        department.name,
        deductionItems,
        ticket.id,
        tenantId,
        `replay-${group.externalTicketId}-${tenantId}`
      );
      deductedStocks.push(...res.deductedStocks);
      warnings.push(...res.warnings);

      for (const { pendingItem } of group.items) {
        pendingItem.status = 'replayed';
        pendingItem.replayed_at = new Date();
        replayedCount++;
      }
    }

    if (replayedCount > 0) {
      eventBus.emit(Events.DATA_STOCKS_UPDATED, {
        tenantId,
        source: 'pending_replay',
        replayedCount,
      });
    }

    const remainingPendingCount = (demoDb.pending_sales_items || []).filter(
      (p: any) => p.tenant_id === tenantId && p.status === 'pending'
    ).length;

    return { replayedCount, ignoredCount, remainingPendingCount, deductedStocks, warnings };
  }

  // PostgreSQL mode
  const { client, release } = await getClient();
  try {
    await client.query('BEGIN');

    const params: any[] = [tenantId];
    let sql = `SELECT * FROM pending_sales_items WHERE tenant_id = $1 AND status = 'pending'`;
    if (options.externalProductId) {
      params.push(options.externalProductId);
      sql += ` AND external_product_id = $${params.length}`;
    }
    if (options.connectorType) {
      params.push(options.connectorType);
      sql += ` AND connector_type = $${params.length}`;
    }
    sql += ` ORDER BY ticket_date ASC, id ASC FOR UPDATE`;

    const pendingRes = await client.query(sql, params);
    const mappedGroups = new Map<string, { departmentId: number; externalTicketId: string; ticketDate: any; items: any[] }>();

    for (const item of pendingRes.rows) {
      const mapRes = await client.query(
        `SELECT id, mepos_product_id, mapping_status, COALESCE(dosage_multiplier, 1.0) as dosage_multiplier, department_id
         FROM product_mappings
         WHERE tenant_id = $1 AND connector_type = $2 AND external_product_id = $3`,
        [tenantId, item.connector_type, item.external_product_id]
      );
      if (mapRes.rows.length === 0) continue;
      const mapping = mapRes.rows[0];

      if (mapping.mapping_status === 'ignored') {
        await client.query(
          `UPDATE pending_sales_items SET status = 'ignored', replayed_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [item.id]
        );
        ignoredCount++;
        continue;
      }

      if (mapping.mapping_status === 'mapped' && mapping.mepos_product_id) {
        const targetDeptId = mapping.department_id || item.department_id;
        const groupKey = `${targetDeptId}::${item.external_ticket_id}`;
        if (!mappedGroups.has(groupKey)) {
          mappedGroups.set(groupKey, {
            departmentId: targetDeptId,
            externalTicketId: item.external_ticket_id,
            ticketDate: item.ticket_date,
            items: [],
          });
        }
        mappedGroups.get(groupKey)!.items.push({
          pendingItem: item,
          recipeId: mapping.mepos_product_id,
          dosageMultiplier: parseFloat(mapping.dosage_multiplier) || 1,
        });
      }
    }

    for (const group of mappedGroups.values()) {
      const deptRes = await client.query(
        'SELECT name FROM departments WHERE id = $1 AND tenant_id = $2',
        [group.departmentId, tenantId]
      );
      if (deptRes.rows.length === 0) continue;

      const departmentName = deptRes.rows[0].name;
      const stockDeptId = await getEffectiveDepartmentId(group.departmentId, tenantId);
      const groupAmount = group.items.reduce(
        (sum, entry) => sum + parseFloat(entry.pendingItem.quantity) * parseFloat(entry.pendingItem.unit_price),
        0
      );

      let ticketId: number;
      const existingTicket = await client.query(
        'SELECT id FROM sales_tickets WHERE department_id = $1 AND external_ticket_id = $2 AND tenant_id = $3',
        [group.departmentId, group.externalTicketId, tenantId]
      );
      if (existingTicket.rows.length > 0) {
        ticketId = existingTicket.rows[0].id;
        await client.query(
          'UPDATE sales_tickets SET total_amount = COALESCE(total_amount, 0) + $1 WHERE id = $2',
          [groupAmount, ticketId]
        );
      } else {
        const insTicket = await client.query(
          `INSERT INTO sales_tickets (external_ticket_id, department_id, ticket_date, total_amount, tenant_id)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [group.externalTicketId, group.departmentId, group.ticketDate, groupAmount, tenantId]
        );
        ticketId = insTicket.rows[0].id;
      }

      const deductionItems = [];
      for (const { pendingItem, recipeId, dosageMultiplier } of group.items) {
        await client.query(
          `INSERT INTO sales_ticket_items (sales_ticket_id, tenant_id, recipe_id, quantity, unit_price)
           VALUES ($1, $2, $3, $4, $5)`,
          [ticketId, tenantId, recipeId, pendingItem.quantity, pendingItem.unit_price]
        );
        deductionItems.push({
          recipe_id: recipeId,
          quantity: pendingItem.quantity,
          unit_price: pendingItem.unit_price,
          dosage_multiplier: dosageMultiplier,
          ...(pendingItem.quantity_served !== null && pendingItem.quantity_served !== undefined
            ? { quantity_served: pendingItem.quantity_served }
            : {}),
        });
      }

      const res = await processSaleDeduction(
        client,
        group.departmentId,
        stockDeptId,
        departmentName,
        deductionItems,
        ticketId,
        tenantId,
        `replay-${group.externalTicketId}-${tenantId}`
      );
      deductedStocks.push(...res.deductedStocks);
      warnings.push(...res.warnings);

      for (const { pendingItem } of group.items) {
        await client.query(
          `UPDATE pending_sales_items SET status = 'replayed', replayed_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [pendingItem.id]
        );
        replayedCount++;
      }
    }

    await client.query('COMMIT');

    if (replayedCount > 0) {
      eventBus.emit(Events.DATA_STOCKS_UPDATED, {
        tenantId,
        source: 'pending_replay',
        replayedCount,
      });
    }

    const remRes = await query(
      `SELECT COUNT(*) FROM pending_sales_items WHERE tenant_id = $1 AND status = 'pending'`,
      [tenantId]
    );

    return {
      replayedCount,
      ignoredCount,
      remainingPendingCount: parseInt(remRes.rows[0]?.count || '0', 10),
      deductedStocks,
      warnings,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    release();
  }
}
