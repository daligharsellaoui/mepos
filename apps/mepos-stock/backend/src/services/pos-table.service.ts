// ============================================================
// mePOS — Point of Sale: Table Service
// ============================================================
// CRUD for restaurant tables with zone management.

import { query, isDemoMode, demoDb } from '../database';

interface PosTable {
  id: number;
  tenant_id: number;
  number: number;
  capacity: number;
  zone: string;
  status: 'free' | 'occupied' | 'reserved';
  qr_code: string | null;
  created_at: Date;
}

export async function getTables(tenantId: number, zone?: string): Promise<PosTable[]> {
  if (isDemoMode) {
    let tables = demoDb.pos_tables?.filter((t: any) => t.tenant_id === tenantId) || [];
    if (zone) tables = tables.filter((t: any) => t.zone === zone);
    return tables.sort((a: any, b: any) => a.number - b.number);
  }
  if (zone) {
    const result = await query(
      `SELECT * FROM pos_tables WHERE tenant_id = $1 AND zone = $2 ORDER BY number ASC`,
      [tenantId, zone]
    );
    return result.rows;
  }
  const result = await query(
    `SELECT * FROM pos_tables WHERE tenant_id = $1 ORDER BY zone, number ASC`,
    [tenantId]
  );
  return result.rows;
}

export async function getTable(tenantId: number, id: number): Promise<PosTable | null> {
  if (isDemoMode) {
    return demoDb.pos_tables?.find((t: any) => t.id === id && t.tenant_id === tenantId) || null;
  }
  const result = await query(
    `SELECT * FROM pos_tables WHERE id = $1 AND tenant_id = $2`,
    [id, tenantId]
  );
  return result.rows[0] || null;
}

export async function createTable(tenantId: number, data: {
  number: number; capacity: number; zone: string;
}): Promise<PosTable> {
  if (isDemoMode) {
    const tables = demoDb.pos_tables || [];
    const id = tables.length + 1;
    const table: any = { id, tenant_id: tenantId, ...data, status: 'free', qr_code: null, created_at: new Date() };
    tables.push(table);
    return table;
  }
  const result = await query(
    `INSERT INTO pos_tables (tenant_id, number, capacity, zone) VALUES ($1, $2, $3, $4) RETURNING *`,
    [tenantId, data.number, data.capacity, data.zone]
  );
  return result.rows[0];
}

export async function updateTableStatus(tenantId: number, id: number, status: string): Promise<PosTable> {
  if (isDemoMode) {
    const table = demoDb.pos_tables?.find((t: any) => t.id === id && t.tenant_id === tenantId);
    if (!table) throw new Error('Table non trouvée');
    table.status = status;
    return table;
  }
  const result = await query(
    `UPDATE pos_tables SET status = $1 WHERE id = $2 AND tenant_id = $3 RETURNING *`,
    [status, id, tenantId]
  );
  if (result.rowCount === 0) throw new Error('Table non trouvée');
  return result.rows[0];
}

export async function getZones(tenantId: number): Promise<string[]> {
  if (isDemoMode) {
    const zones = new Set<string>();
    (demoDb.pos_tables || [])
      .filter((t: any) => t.tenant_id === tenantId)
      .forEach((t: any) => zones.add(t.zone));
    return Array.from(zones);
  }
  const result = await query(
    `SELECT DISTINCT zone FROM pos_tables WHERE tenant_id = $1 ORDER BY zone ASC`,
    [tenantId]
  );
  return result.rows.map((r: any) => r.zone);
}
