// ============================================================
// mePOS — Point of Sale: Menu Service
// ============================================================
// CRUD for POS categories and menu items.
// Each operation is scoped by tenantId.

import { query, isDemoMode, demoDb } from '../database';

interface Category {
  id: number;
  tenant_id: number;
  name: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
  created_at: Date;
}

interface MenuItem {
  id: number;
  tenant_id: number;
  category_id: number;
  name: string;
  description: string | null;
  price: number;
  unit: string;
  popular: boolean;
  is_active: boolean;
  sort_order: number;
  recipe_id?: number | null;
  department_id?: number | null;
  created_at: Date;
}

// ── Categories ──

export async function getCategories(tenantId: number): Promise<Category[]> {
  if (isDemoMode) {
    const cats = demoDb.pos_categories?.filter((c: any) => c.tenant_id === tenantId && c.is_active) || [];
    return cats.sort((a: any, b: any) => a.sort_order - b.sort_order);
  }
  const result = await query(
    `SELECT * FROM pos_categories WHERE tenant_id = $1 AND is_active = TRUE ORDER BY sort_order ASC`,
    [tenantId]
  );
  return result.rows;
}

export async function createCategory(tenantId: number, data: { name: string; icon?: string; sort_order?: number }): Promise<Category> {
  const sortOrder = data.sort_order ?? 0;
  if (isDemoMode) {
    const cats = demoDb.pos_categories || [];
    const id = cats.length + 1;
    const cat: any = { id, tenant_id: tenantId, name: data.name, icon: data.icon || '🍽️', sort_order: sortOrder, is_active: true, created_at: new Date() };
    cats.push(cat);
    return cat;
  }
  const result = await query(
    `INSERT INTO pos_categories (tenant_id, name, icon, sort_order) VALUES ($1, $2, $3, $4) RETURNING *`,
    [tenantId, data.name, data.icon || '🍽️', sortOrder]
  );
  return result.rows[0];
}

export async function getCategory(tenantId: number, id: number): Promise<Category | null> {
  if (isDemoMode) {
    const cat = demoDb.pos_categories?.find((c: any) => c.id === id && c.tenant_id === tenantId);
    return cat || null;
  }
  const result = await query(
    `SELECT * FROM pos_categories WHERE id = $1 AND tenant_id = $2`,
    [id, tenantId]
  );
  return result.rows[0] || null;
}

export async function updateCategory(tenantId: number, id: number, data: Partial<Category>): Promise<Category> {
  if (isDemoMode) {
    const cat = demoDb.pos_categories?.find((c: any) => c.id === id && c.tenant_id === tenantId);
    if (!cat) throw new Error('Catégorie non trouvée');
    Object.assign(cat, data);
    return cat;
  }
  const fields: string[] = [];
  const values: any[] = [];
  let idx = 1;
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && ['name', 'icon', 'sort_order', 'is_active'].includes(key)) {
      fields.push(`${key} = $${idx}`);
      values.push(value);
      idx++;
    }
  }
  if (fields.length === 0) throw new Error('Aucun champ à mettre à jour');
  values.push(id, tenantId);
  const result = await query(
    `UPDATE pos_categories SET ${fields.join(', ')} WHERE id = $${idx} AND tenant_id = $${idx + 1} RETURNING *`,
    values
  );
  return result.rows[0];
}

// ── Menu Items ──

export async function getMenuItems(tenantId: number, categoryId?: number): Promise<MenuItem[]> {
  if (isDemoMode) {
    let items = demoDb.pos_menu_items?.filter((i: any) => i.tenant_id === tenantId && i.is_active) || [];
    if (categoryId) items = items.filter((i: any) => i.category_id === categoryId);
    return items.sort((a: any, b: any) => a.sort_order - b.sort_order);
  }
  if (categoryId) {
    const result = await query(
      `SELECT * FROM pos_menu_items WHERE tenant_id = $1 AND category_id = $2 AND is_active = TRUE ORDER BY sort_order ASC`,
      [tenantId, categoryId]
    );
    return result.rows;
  }
  const result = await query(
    `SELECT * FROM pos_menu_items WHERE tenant_id = $1 AND is_active = TRUE ORDER BY category_id, sort_order ASC`,
    [tenantId]
  );
  return result.rows;
}

export async function createMenuItem(tenantId: number, data: {
  category_id: number; name: string; price: number; description?: string;
  unit?: string; popular?: boolean; sort_order?: number;
  recipe_id?: number | null; department_id?: number | null;
}): Promise<MenuItem> {
  if (isDemoMode) {
    const items = demoDb.pos_menu_items || [];
    const id = items.length + 1;
    const item: any = {
      id, tenant_id: tenantId, ...data,
      description: data.description || null,
      unit: data.unit || 'pcs',
      popular: data.popular || false,
      is_active: true,
      sort_order: data.sort_order || 0,
      recipe_id: data.recipe_id ?? null,
      department_id: data.department_id ?? null,
      created_at: new Date(),
    };
    items.push(item);
    return item;
  }
  const result = await query(
    `INSERT INTO pos_menu_items (tenant_id, category_id, name, description, price, unit, popular, sort_order, recipe_id, department_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
    [
      tenantId, data.category_id, data.name, data.description || null, data.price,
      data.unit || 'pcs', data.popular || false, data.sort_order || 0,
      data.recipe_id ?? null, data.department_id ?? null,
    ]
  );
  return result.rows[0];
}

export async function getMenuItem(tenantId: number, id: number): Promise<MenuItem | null> {
  if (isDemoMode) {
    const item = demoDb.pos_menu_items?.find((i: any) => i.id === id && i.tenant_id === tenantId);
    return item || null;
  }
  const result = await query(
    `SELECT * FROM pos_menu_items WHERE id = $1 AND tenant_id = $2`,
    [id, tenantId]
  );
  return result.rows[0] || null;
}

export async function updateMenuItem(tenantId: number, id: number, data: Partial<MenuItem>): Promise<MenuItem> {
  if (isDemoMode) {
    const item = demoDb.pos_menu_items?.find((i: any) => i.id === id && i.tenant_id === tenantId);
    if (!item) throw new Error('Article non trouvé');
    Object.assign(item, data);
    return item;
  }
  const fields: string[] = [];
  const values: any[] = [];
  let idx = 1;
  const allowed = ['category_id', 'name', 'description', 'price', 'unit', 'popular', 'is_active', 'sort_order', 'recipe_id', 'department_id'];
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && allowed.includes(key)) {
      fields.push(`${key} = $${idx}`);
      values.push(value);
      idx++;
    }
  }
  if (fields.length === 0) throw new Error('Aucun champ à mettre à jour');
  values.push(id, tenantId);
  const result = await query(
    `UPDATE pos_menu_items SET ${fields.join(', ')} WHERE id = $${idx} AND tenant_id = $${idx + 1} RETURNING *`,
    values
  );
  return result.rows[0];
}

export async function deleteMenuItem(tenantId: number, id: number): Promise<void> {
  if (isDemoMode) {
    const idx = demoDb.pos_menu_items?.findIndex((i: any) => i.id === id && i.tenant_id === tenantId) ?? -1;
    if (idx === -1) throw new Error('Article non trouvé');
    demoDb.pos_menu_items.splice(idx, 1);
    return;
  }
  const result = await query(
    `DELETE FROM pos_menu_items WHERE id = $1 AND tenant_id = $2`,
    [id, tenantId]
  );
  if (result.rowCount === 0) throw new Error('Article non trouvé');
}
