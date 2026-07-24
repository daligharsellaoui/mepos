// ============================================================
// mePOS — Point of Sale: Customer Service
// ============================================================

import { query, isDemoMode, demoDb } from '../database';

// ── Customers ──

export async function getCustomers(tenantId: number, search?: string): Promise<any[]> {
  if (isDemoMode) {
    let customers = demoDb.pos_customers?.filter((c: any) => c.tenant_id === tenantId) || [];
    if (search) {
      const q = search.toLowerCase();
      customers = customers.filter((c: any) =>
        c.name.toLowerCase().includes(q) || c.phone?.includes(q) || c.email?.toLowerCase().includes(q)
      );
    }
    return customers;
  }
  if (search) {
    const result = await query(`
      SELECT * FROM pos_customers WHERE tenant_id = $1 AND
        (LOWER(name) LIKE LOWER($2) OR phone LIKE $2 OR LOWER(email) LIKE LOWER($2))
      ORDER BY name ASC
    `, [tenantId, `%${search}%`]);
    return result.rows;
  }
  const result = await query(
    `SELECT * FROM pos_customers WHERE tenant_id = $1 ORDER BY name ASC`,
    [tenantId]
  );
  return result.rows;
}

export async function getCustomer(tenantId: number, id: number): Promise<any | null> {
  if (isDemoMode) {
    return demoDb.pos_customers?.find((c: any) => c.id === id && c.tenant_id === tenantId) || null;
  }
  const result = await query(
    `SELECT * FROM pos_customers WHERE id = $1 AND tenant_id = $2`,
    [id, tenantId]
  );
  return result.rows[0] || null;
}

export async function createCustomer(tenantId: number, data: {
  name: string; phone?: string; email?: string;
}): Promise<any> {
  if (isDemoMode) {
    const customers = demoDb.pos_customers || [];
    const id = customers.length + 1;
    const customer: any = {
      id, tenant_id: tenantId, name: data.name,
      phone: data.phone || null, email: data.email || null,
      total_visits: 0, total_spent: 0, loyalty_points: 0,
      created_at: new Date(),
    };
    customers.push(customer);
    return customer;
  }
  const result = await query(`
    INSERT INTO pos_customers (tenant_id, name, phone, email)
    VALUES ($1, $2, $3, $4) RETURNING *
  `, [tenantId, data.name, data.phone || null, data.email || null]);
  return result.rows[0];
}
