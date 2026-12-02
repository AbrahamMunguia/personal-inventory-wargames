/**
 * Build-time stand-in for @alpaca-software/40kdc-data.
 *
 * next.config.ts aliases the real package to this file whenever
 * NEXT_PUBLIC_ENABLE_40KDC_LOOKUP !== "true", so the ~14 MB dataset chunk is
 * not emitted into `out/` (and therefore not redistributed by a public
 * GitHub Pages deploy). unit-lookup.ts / unit-points.ts never call into it in
 * that mode; the exports only exist to keep the module shape resolvable.
 */
export const units = {
  all: [] as const,
  findAll: (): [] => [],
  getAny: (): undefined => undefined,
};

export const factions = { all: [] as const };

export const dataset = { gameVersions: [] as const };

export function normalizeName(input: string): string {
  return input.toLowerCase();
}

export function baseUnitPoints(): undefined {
  return undefined;
}

export function pointsTierMissing(): true {
  return true;
}
