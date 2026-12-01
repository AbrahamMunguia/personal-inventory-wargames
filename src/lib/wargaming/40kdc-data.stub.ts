/**
 * Build-time stand-in for @alpaca-software/40kdc-data.
 *
 * next.config.ts aliases the real package to this file whenever
 * NEXT_PUBLIC_ENABLE_40KDC_LOOKUP !== "true", so the ~14 MB dataset chunk is
 * not emitted into `out/` (and therefore not redistributed by a public
 * GitHub Pages deploy). unit-lookup.ts never calls into it in that mode; the
 * exports only exist to keep the module shape resolvable.
 */
export const units = {
  findAll: (): [] => [],
  getAny: (): undefined => undefined,
};

export function baseUnitPoints(): undefined {
  return undefined;
}

export function pointsTierMissing(): true {
  return true;
}
