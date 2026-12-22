import { Decimal } from 'decimal.js';
import { query, isDemoMode, demoDb } from '../database';
import { createTransferRequest } from './transfer.service';

export interface ParLevelInput {
  department_id: number;
  ingredient_id: number;
  min_quantity: number;
  par_quantity: number;
}

/**
 * Create or update a department's Min / Par stock levels for an ingredient.
 */
export async function setParLevel(tenantId: number, input: ParLevelInput): Promise<any> {
  if (input.min_quantity < 0 || input.par_quantity < 0) {
    throw new Error('Les niveaux min et par doivent être positifs ou nuls');
  }
  if (input.par_quantity < input.min_quantity) {
    throw new Error('Le niveau cible (par_quantity) doit être supérieur ou égal au minimum (min_quantity)');
  }

  if (isDemoMode) {
    if (!demoDb.department_par_levels) demoDb.department_par_levels = [];
    const existing = demoDb.department_par_levels.find(
      (p: any) =>
        p.tenant_id === tenantId &&
        p.department_id === input.department_id &&
        p.ingredient_id === input.ingredient_id
    );
    if (existing) {
      existing.min_quantity = input.min_quantity;
      existing.par_quantity = input.par_quantity;
      existing.updated_at = new Date();
      return existing;
    }

    const row = {
      id: demoDb.department_par_levels.length + 1,
      tenant_id: tenantId,
      department_id: input.department_id,
      ingredient_id: input.ingredient_id,
      min_quantity: input.min_quantity,
      par_quantity: input.par_quantity,
      created_at: new Date(),
      updated_at: new Date(),
    };
    demoDb.department_par_levels.push(row);
    return row;
  }

  const res = await query(
    `INSERT INTO department_par_levels (tenant_id, department_id, ingredient_id, min_quantity, par_quantity)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (tenant_id, department_id, ingredient_id)
     DO UPDATE SET min_quantity = EXCLUDED.min_quantity, par_quantity = EXCLUDED.par_quantity, updated_at = CURRENT_TIMESTAMP
     RETURNING *`,
    [tenantId, input.department_id, input.ingredient_id, input.min_quantity, input.par_quantity]
  );
  return res.rows[0];
}

/**
 * List configured Par Levels (optionally filtered by department).
 */
export async function getParLevels(tenantId: number, departmentId?: number): Promise<any[]> {
  if (isDemoMode) {
    return (demoDb.department_par_levels || [])
      .filter((p: any) => p.tenant_id === tenantId && (!departmentId || p.department_id === departmentId))
      .map((p: any) => {
        const ing = (demoDb.ingredients || []).find((i: any) => i.id === p.ingredient_id);
        const dept = (demoDb.departments || []).find((d: any) => d.id === p.department_id);
        return {
          ...p,
          ingredient_name: ing?.name || 'Inconnu',
          unit: ing?.unit || '',
          department_name: dept?.name || 'Inconnu',
        };
      });
  }

  const params: any[] = [tenantId];
  let where = 'pl.tenant_id = $1';
  if (departmentId) {
    params.push(departmentId);
    where += ` AND pl.department_id = $${params.length}`;
  }

  const res = await query(
    `SELECT pl.*, i.name as ingredient_name, i.unit, d.name as department_name
     FROM department_par_levels pl
     JOIN ingredients i ON i.id = pl.ingredient_id
     JOIN departments d ON d.id = pl.department_id
     WHERE ${where}
     ORDER BY d.name ASC, i.name ASC`,
    params
  );
  return res.rows;
}

/**
 * Compute internal replenishment suggestions for a consuming department (e.g., Bar, Kitchen, Lounge)
 * against a source warehouse (defaults to Central/first isolated department).
 */
export async function getReplenishmentSuggestions(
  tenantId: number,
  destinationDepartmentId: number,
  sourceDepartmentId?: number,
  includeBelowPar: boolean = false
): Promise<{
  source_department_id: number | null;
  destination_department_id: number;
  suggestions: Array<{
    ingredient_id: number;
    ingredient_name: string;
    unit: string;
    current_quantity: number;
    min_quantity: number;
    par_quantity: number;
    source_available_quantity: number;
    suggested_quantity: number;
  }>;
}> {
  let resolvedSourceId = sourceDepartmentId || null;

  if (isDemoMode) {
    if (!resolvedSourceId) {
      const central = (demoDb.departments || []).find(
        (d: any) =>
          d.tenant_id === tenantId &&
          d.id !== destinationDepartmentId &&
          (d.name.toLowerCase().includes('central') || d.name.toLowerCase().includes('réserve') || d.name.toLowerCase().includes('reserve'))
      ) || (demoDb.departments || []).find((d: any) => d.tenant_id === tenantId && d.id !== destinationDepartmentId);
      resolvedSourceId = central?.id || null;
    }

    const parRows = (demoDb.department_par_levels || []).filter(
      (p: any) => p.tenant_id === tenantId && p.department_id === destinationDepartmentId
    );

    const suggestions = [];
    for (const p of parRows) {
      const destStock = (demoDb.inventory_stocks || []).find(
        (s: any) => s.department_id === destinationDepartmentId && s.ingredient_id === p.ingredient_id
      );
      const currentQty = new Decimal(destStock?.quantity || 0);
      const minQty = new Decimal(p.min_quantity || 0);
      const parQty = new Decimal(p.par_quantity || 0);

      const needsRestock = includeBelowPar
        ? currentQty.lessThan(parQty)
        : currentQty.lessThanOrEqualTo(minQty) && currentQty.lessThan(parQty);

      if (!needsRestock) continue;

      const srcStock = resolvedSourceId
        ? (demoDb.inventory_stocks || []).find(
            (s: any) => s.department_id === resolvedSourceId && s.ingredient_id === p.ingredient_id
          )
        : null;
      const srcAvail = new Decimal(srcStock?.quantity || 0);
      const desired = parQty.minus(currentQty);
      const suggested = Decimal.min(desired, srcAvail.greaterThan(0) ? srcAvail : desired);
      const ing = (demoDb.ingredients || []).find((i: any) => i.id === p.ingredient_id);

      suggestions.push({
        ingredient_id: p.ingredient_id,
        ingredient_name: ing?.name || 'Inconnu',
        unit: ing?.unit || '',
        current_quantity: currentQty.toDecimalPlaces(4).toNumber(),
        min_quantity: minQty.toDecimalPlaces(4).toNumber(),
        par_quantity: parQty.toDecimalPlaces(4).toNumber(),
        source_available_quantity: srcAvail.toDecimalPlaces(4).toNumber(),
        suggested_quantity: Decimal.max(0, suggested).toDecimalPlaces(4).toNumber(),
      });
    }

    return {
      source_department_id: resolvedSourceId,
      destination_department_id: destinationDepartmentId,
      suggestions,
    };
  }

  if (!resolvedSourceId) {
    const srcRes = await query(
      `SELECT id FROM departments
       WHERE tenant_id = $1 AND id <> $2
       ORDER BY (LOWER(name) LIKE '%central%' OR LOWER(name) LIKE '%reserve%' OR LOWER(name) LIKE '%réserve%') DESC, id ASC
       LIMIT 1`,
      [tenantId, destinationDepartmentId]
    );
    resolvedSourceId = srcRes.rows[0]?.id || null;
  }

  const res = await query(
    `SELECT pl.ingredient_id, pl.min_quantity, pl.par_quantity, i.name as ingredient_name, i.unit,
            COALESCE(ds.quantity, 0) as current_quantity,
            COALESCE(ss.quantity, 0) as source_available_quantity
     FROM department_par_levels pl
     JOIN ingredients i ON i.id = pl.ingredient_id
     LEFT JOIN inventory_stocks ds ON ds.department_id = pl.department_id AND ds.ingredient_id = pl.ingredient_id AND ds.tenant_id = pl.tenant_id
     LEFT JOIN inventory_stocks ss ON ss.department_id = $3 AND ss.ingredient_id = pl.ingredient_id AND ss.tenant_id = pl.tenant_id
     WHERE pl.tenant_id = $1 AND pl.department_id = $2`,
    [tenantId, destinationDepartmentId, resolvedSourceId]
  );

  const suggestions = [];
  for (const row of res.rows) {
    const currentQty = new Decimal(row.current_quantity || 0);
    const minQty = new Decimal(row.min_quantity || 0);
    const parQty = new Decimal(row.par_quantity || 0);
    const needsRestock = includeBelowPar
      ? currentQty.lessThan(parQty)
      : currentQty.lessThanOrEqualTo(minQty) && currentQty.lessThan(parQty);

    if (!needsRestock) continue;

    const srcAvail = new Decimal(row.source_available_quantity || 0);
    const desired = parQty.minus(currentQty);
    const suggested = Decimal.min(desired, srcAvail.greaterThan(0) ? srcAvail : desired);

    suggestions.push({
      ingredient_id: row.ingredient_id,
      ingredient_name: row.ingredient_name,
      unit: row.unit || '',
      current_quantity: currentQty.toDecimalPlaces(4).toNumber(),
      min_quantity: minQty.toDecimalPlaces(4).toNumber(),
      par_quantity: parQty.toDecimalPlaces(4).toNumber(),
      source_available_quantity: srcAvail.toDecimalPlaces(4).toNumber(),
      suggested_quantity: Decimal.max(0, suggested).toDecimalPlaces(4).toNumber(),
    });
  }

  return {
    source_department_id: resolvedSourceId,
    destination_department_id: destinationDepartmentId,
    suggestions,
  };
}

/**
 * One-click generation of transfer requests for all ingredients below Par/Min in a department.
 */
export async function generateReplenishmentRequests(
  tenantId: number,
  destinationDepartmentId: number,
  sourceDepartmentId?: number,
  requestedBy: number | null = null,
  includeBelowPar: boolean = false
): Promise<{ created_count: number; requests: any[] }> {
  const { source_department_id, suggestions } = await getReplenishmentSuggestions(
    tenantId,
    destinationDepartmentId,
    sourceDepartmentId,
    includeBelowPar
  );

  if (!source_department_id) {
    throw new Error('Aucun dépôt source trouvé pour générer le réassort');
  }

  const requests = [];
  for (const s of suggestions) {
    if (s.suggested_quantity <= 0) continue;
    const req = await createTransferRequest(
      source_department_id,
      destinationDepartmentId,
      s.ingredient_id,
      s.suggested_quantity,
      requestedBy,
      tenantId
    );
    requests.push(req);
  }

  return { created_count: requests.length, requests };
}
