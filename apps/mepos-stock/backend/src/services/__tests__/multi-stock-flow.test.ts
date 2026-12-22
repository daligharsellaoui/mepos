import { describe, it, expect, beforeEach } from 'vitest';
import { demoDb } from '../../database';
import { setParLevel, getReplenishmentSuggestions, generateReplenishmentRequests } from '../par-level.service';
import { dispatchTransferRequest, confirmTransferReceipt } from '../transfer.service';
import { createCountSession } from '../inventory-count.service';

describe('Phase 4: Multi-Stock Par Levels, Two-Step Transit & Flash Shift Counts (Demo Mode)', () => {
  const tid = 55;
  const centralId = 551;
  const barId = 552;
  const ginId = 5501;
  const coffeeId = 5502;
  const recipeId = 5551;

  beforeEach(() => {
    demoDb.departments = demoDb.departments.filter((d: any) => d.tenant_id !== tid);
    demoDb.ingredients = demoDb.ingredients.filter((i: any) => i.tenant_id !== tid);
    demoDb.recipes = demoDb.recipes.filter((r: any) => r.tenant_id !== tid);
    demoDb.recipe_ingredients = demoDb.recipe_ingredients.filter((ri: any) => ri.tenant_id !== tid);
    demoDb.inventory_stocks = demoDb.inventory_stocks.filter(
      (s: any) => s.department_id !== centralId && s.department_id !== barId
    );
    demoDb.department_par_levels = (demoDb.department_par_levels || []).filter((p: any) => p.tenant_id !== tid);
    demoDb.transfer_requests = demoDb.transfer_requests.filter((t: any) => t.tenant_id !== tid);
    demoDb.ingredient_losses = demoDb.ingredient_losses.filter((l: any) => l.tenant_id !== tid);
    demoDb.inventory_counts = demoDb.inventory_counts.filter((c: any) => c.tenant_id !== tid);
    demoDb.inventory_count_items = demoDb.inventory_count_items.filter((ci: any) => ci.tenant_id !== tid);

    demoDb.departments.push(
      { id: centralId, tenant_id: tid, name: 'Réserve Centrale 55', stock_type: 'isolated' },
      { id: barId, tenant_id: tid, name: 'Bar Lounge 55', stock_type: 'isolated' }
    );

    demoDb.ingredients.push(
      { id: ginId, tenant_id: tid, name: 'Gin Premium', unit: 'bouteille', purchase_price_per_unit: 50, alert_threshold: 2 },
      { id: coffeeId, tenant_id: tid, name: 'Café Arabica', unit: 'kg', purchase_price_per_unit: 30, alert_threshold: 1 }
    );

    demoDb.recipes.push({ id: recipeId, tenant_id: tid, name: 'Gin Tonic', sale_price: 25, is_active: true });
    demoDb.recipe_ingredients.push({ id: 55001, tenant_id: tid, recipe_id: recipeId, ingredient_id: ginId, quantity_needed: 0.1 });

    demoDb.inventory_stocks.push(
      { id: 55001, department_id: centralId, ingredient_id: ginId, quantity: 20 },
      { id: 55002, department_id: centralId, ingredient_id: coffeeId, quantity: 15 },
      { id: 55003, department_id: barId, ingredient_id: ginId, quantity: 1 },    // below min (2)
      { id: 55004, department_id: barId, ingredient_id: coffeeId, quantity: 4 }  // above min (2)
    );
  });

  it('computes Par Level replenishment suggestions and executes 2-step dispatch/receive with transit loss', async () => {
    await setParLevel(tid, { department_id: barId, ingredient_id: ginId, min_quantity: 2, par_quantity: 6 });
    await setParLevel(tid, { department_id: barId, ingredient_id: coffeeId, min_quantity: 2, par_quantity: 5 });

    const preview = await getReplenishmentSuggestions(tid, barId, centralId);
    expect(preview.suggestions).toHaveLength(1);
    expect(preview.suggestions[0]).toMatchObject({
      ingredient_id: ginId,
      current_quantity: 1,
      par_quantity: 6,
      suggested_quantity: 5,
    });

    const generated = await generateReplenishmentRequests(tid, barId, centralId, 1);
    expect(generated.created_count).toBe(1);
    const req = generated.requests[0];
    expect(req.status).toBe('pending');

    // Step 1: Dispatch 5 bottles from Central -> Central becomes 15, Bar still 1
    const dispatched = await dispatchTransferRequest(req.id, 1, tid);
    expect(dispatched.status).toBe('in_transit');
    expect(demoDb.inventory_stocks.find((s: any) => s.department_id === centralId && s.ingredient_id === ginId).quantity).toBe(15);
    expect(demoDb.inventory_stocks.find((s: any) => s.department_id === barId && s.ingredient_id === ginId).quantity).toBe(1);

    // Step 2: Bar receives 4 bottles (1 bottle broken in transit!)
    const received = await confirmTransferReceipt(req.id, 2, 4, '1 bouteille cassée', tid);
    expect(received.status).toBe('received');
    expect(received.received_quantity).toBe(4);
    expect(received.transit_loss_quantity).toBe(1);
    expect(demoDb.inventory_stocks.find((s: any) => s.department_id === barId && s.ingredient_id === ginId).quantity).toBe(5);

    const transitLoss = demoDb.ingredient_losses.find((l: any) => l.tenant_id === tid && l.ingredient_id === ginId);
    expect(transitLoss).toBeDefined();
    expect(transitLoss.quantity).toBe(1);
    expect(transitLoss.cost_loss).toBe(50);
  });

  it('creates targeted Flash Shift Counts limited to selected sensitive ingredients', async () => {
    const flashSession = await createCountSession(
      { warehouse_id: barId, session_type: 'flash', ingredient_ids: [ginId], notes: 'Clôture Bar 02h' },
      tid,
      1
    );

    expect(flashSession.session_type).toBe('flash');
    const items = demoDb.inventory_count_items.filter((i: any) => i.count_session_id === flashSession.id);
    expect(items).toHaveLength(1);
    expect(items[0].ingredient_id).toBe(ginId);
    expect(items[0].expected_quantity).toBe(1);
  });
});
