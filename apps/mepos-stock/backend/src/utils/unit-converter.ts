import { Decimal } from 'decimal.js';

type UnitFamily = 'mass' | 'volume' | 'count';

interface UnitDef {
  family: UnitFamily;
  /** Factor to convert to the base unit of its family (g for mass, ml for volume, pcs for count) */
  toBase: number;
}

const UNIT_DEFS: Record<string, UnitDef> = {
  // Mass (base: g)
  mg: { family: 'mass', toBase: 0.001 },
  g: { family: 'mass', toBase: 1 },
  gr: { family: 'mass', toBase: 1 },
  gramme: { family: 'mass', toBase: 1 },
  grammes: { family: 'mass', toBase: 1 },
  kg: { family: 'mass', toBase: 1000 },

  // Volume (base: ml)
  ml: { family: 'volume', toBase: 1 },
  cl: { family: 'volume', toBase: 10 },
  dl: { family: 'volume', toBase: 100 },
  l: { family: 'volume', toBase: 1000 },
  lt: { family: 'volume', toBase: 1000 },
  litre: { family: 'volume', toBase: 1000 },
  litres: { family: 'volume', toBase: 1000 },

  // Count (base: pcs)
  pcs: { family: 'count', toBase: 1 },
  pc: { family: 'count', toBase: 1 },
  u: { family: 'count', toBase: 1 },
  unite: { family: 'count', toBase: 1 },
  unites: { family: 'count', toBase: 1 },
  unit: { family: 'count', toBase: 1 },
  piece: { family: 'count', toBase: 1 },
  pieces: { family: 'count', toBase: 1 },
  pièce: { family: 'count', toBase: 1 },
  pièces: { family: 'count', toBase: 1 },
};

export function normalizeUnit(unit?: string | null): string {
  return (unit || '').trim().toLowerCase();
}

/**
 * Convert a quantity from `fromUnit` into `toUnit` using exact Decimal arithmetic.
 */
export function convertQuantity(
  quantity: number | string | Decimal,
  fromUnit: string | undefined | null,
  toUnit: string | undefined | null
): Decimal {
  const qty = new Decimal(quantity);
  const fromNorm = normalizeUnit(fromUnit);
  const toNorm = normalizeUnit(toUnit);

  if (!fromNorm || !toNorm || fromNorm === toNorm) {
    return qty;
  }

  const fromDef = UNIT_DEFS[fromNorm];
  const toDef = UNIT_DEFS[toNorm];

  if (!fromDef || !toDef) {
    throw new Error(`Unité non reconnue pour conversion : "${fromUnit}" → "${toUnit}"`);
  }

  if (fromDef.family !== toDef.family) {
    throw new Error(`Unités incompatibles : impossible de convertir "${fromUnit}" vers "${toUnit}"`);
  }

  return qty.times(fromDef.toBase).dividedBy(toDef.toBase);
}

export function areUnitsCompatible(unitA?: string | null, unitB?: string | null): boolean {
  const a = normalizeUnit(unitA);
  const b = normalizeUnit(unitB);
  if (!a || !b || a === b) return true;
  const defA = UNIT_DEFS[a];
  const defB = UNIT_DEFS[b];
  return Boolean(defA && defB && defA.family === defB.family);
}
