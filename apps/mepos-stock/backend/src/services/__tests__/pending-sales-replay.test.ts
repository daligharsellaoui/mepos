import { describe, it, expect, beforeEach } from 'vitest';
import { demoDb } from '../../database';
import { syncTickets } from '../sales.service';
import { updateMapping } from '../mapping.service';
import { getPendingSalesQueue, replayPendingSales } from '../pending-sales.service';

describe('Pending Sales Queue & Auto-Replay (Demo Mode)', () => {
  const testTenantId = 99;
  const testDeptId = 991;
  const testIngId = 9901;
  const testRecipeId = 9951;

  beforeEach(() => {
    demoDb.departments = demoDb.departments.filter((d: any) => d.id !== testDeptId);
    demoDb.ingredients = demoDb.ingredients.filter((i: any) => i.id !== testIngId);
    demoDb.recipes = demoDb.recipes.filter((r: any) => r.id !== testRecipeId);
    demoDb.recipe_ingredients = demoDb.recipe_ingredients.filter((ri: any) => ri.recipe_id !== testRecipeId);
    demoDb.inventory_stocks = demoDb.inventory_stocks.filter((s: any) => s.department_id !== testDeptId);
    demoDb.sales_tickets = demoDb.sales_tickets.filter((t: any) => t.tenant_id !== testTenantId);
    demoDb.sales_ticket_items = demoDb.sales_ticket_items.filter((ti: any) => ti.recipe_id !== testRecipeId);
    demoDb.product_mappings = demoDb.product_mappings.filter((m: any) => m.tenant_id !== testTenantId);
    demoDb.pending_sales_items = demoDb.pending_sales_items.filter((p: any) => p.tenant_id !== testTenantId);

    demoDb.departments.push({
      id: testDeptId,
      tenant_id: testTenantId,
      name: 'Bar Test Replay',
      stock_type: 'isolated',
    });

    demoDb.ingredients.push({
      id: testIngId,
      tenant_id: testTenantId,
      name: 'Menthe Test',
      unit: 'g',
      purchase_price_per_unit: 0.05,
      alert_threshold: 10,
    });

    demoDb.recipes.push({
      id: testRecipeId,
      tenant_id: testTenantId,
      name: 'Mojito Test',
      sale_price: 12,
      is_active: true,
    });

    demoDb.recipe_ingredients.push({
      id: 99001,
      tenant_id: testTenantId,
      recipe_id: testRecipeId,
      ingredient_id: testIngId,
      quantity_needed: 15,
    });

    demoDb.inventory_stocks.push({
      id: 99001,
      department_id: testDeptId,
      ingredient_id: testIngId,
      quantity: 200,
    });
  });

  it('queues unmapped items, registers unmapped product in product_mappings, and avoids duplicates on re-sync', async () => {
    const tickets = [
      {
        external_ticket_id: 'POS-T1',
        ticket_date: '2026-12-22T18:00:00Z',
        total_amount: 24,
        items: [
          {
            external_product_id: 'EXT-MOJITO',
            external_product_name: 'Mojito Spécial',
            quantity: 2,
            unit_price: 12,
          },
        ],
      },
    ];

    const res1 = await syncTickets(testDeptId, tickets, testTenantId, 'csv_z_report');
    expect(res1.syncedTicketsCount).toBe(0);
    expect(res1.queuedPendingCount).toBe(1);
    expect(res1.unmappedProducts).toEqual(['EXT-MOJITO']);

    // Re-syncing the exact same unmapped ticket must not duplicate pending items
    const res2 = await syncTickets(testDeptId, tickets, testTenantId, 'csv_z_report');
    expect(res2.queuedPendingCount).toBe(1);

    const queue = await getPendingSalesQueue(testTenantId);
    expect(queue.totalPendingCount).toBe(1);
    expect(queue.summaryByProduct[0]).toMatchObject({
      external_product_id: 'EXT-MOJITO',
      pending_lines: 1,
      total_quantity: 2,
    });

    const autoCreatedMapping = demoDb.product_mappings.find(
      (m: any) => m.tenant_id === testTenantId && m.external_product_id === 'EXT-MOJITO'
    );
    expect(autoCreatedMapping).toBeDefined();
    expect(autoCreatedMapping.mapping_status).toBe('unmapped');
  });

  it('automatically replays pending sales and deducts stock as soon as mapping is updated', async () => {
    await syncTickets(
      testDeptId,
      [
        {
          external_ticket_id: 'POS-T2',
          ticket_date: '2026-12-22T19:00:00Z',
          total_amount: 36,
          items: [
            {
              external_product_id: 'EXT-MOJITO-2',
              external_product_name: 'Mojito Maison',
              quantity: 3,
              unit_price: 12,
            },
          ],
        },
      ],
      testTenantId,
      'pos'
    );

    const mapping = demoDb.product_mappings.find(
      (m: any) => m.tenant_id === testTenantId && m.external_product_id === 'EXT-MOJITO-2'
    );
    expect(mapping).toBeDefined();

    // Stock should still be 200 before mapping
    const stockBefore = demoDb.inventory_stocks.find(
      (s: any) => s.department_id === testDeptId && s.ingredient_id === testIngId
    );
    expect(stockBefore.quantity).toBe(200);

    // Mapping the product triggers auto-replay (3 * 15g = 45g deducted -> 155g left)
    await updateMapping(mapping.id, testTenantId, {
      mepos_product_id: testRecipeId,
      mapping_status: 'mapped',
      confidence: 100,
    });

    const stockAfter = demoDb.inventory_stocks.find(
      (s: any) => s.department_id === testDeptId && s.ingredient_id === testIngId
    );
    expect(stockAfter.quantity).toBe(155);

    const queueAfter = await getPendingSalesQueue(testTenantId, { status: 'pending' });
    expect(queueAfter.totalPendingCount).toBe(0);

    const replayedItems = await getPendingSalesQueue(testTenantId, { status: 'replayed' });
    expect(replayedItems.items).toHaveLength(1);
  });

  it('marks pending items as ignored when mapping is set to ignored without deducting stock', async () => {
    await syncTickets(
      testDeptId,
      [
        {
          external_ticket_id: 'POS-T3',
          ticket_date: '2026-12-22T20:00:00Z',
          total_amount: 5,
          items: [
            {
              external_product_id: 'EXT-BAG',
              external_product_name: 'Sac Emporter',
              quantity: 5,
              unit_price: 1,
            },
          ],
        },
      ],
      testTenantId,
      'pos'
    );

    const mapping = demoDb.product_mappings.find(
      (m: any) => m.tenant_id === testTenantId && m.external_product_id === 'EXT-BAG'
    );
    await updateMapping(mapping.id, testTenantId, { mapping_status: 'ignored' });

    const stock = demoDb.inventory_stocks.find(
      (s: any) => s.department_id === testDeptId && s.ingredient_id === testIngId
    );
    expect(stock.quantity).toBe(200);

    const replayCheck = await replayPendingSales(testTenantId);
    expect(replayCheck.remainingPendingCount).toBe(0);

    const ignoredQueue = await getPendingSalesQueue(testTenantId, { status: 'ignored' });
    expect(ignoredQueue.items).toHaveLength(1);
  });
});
