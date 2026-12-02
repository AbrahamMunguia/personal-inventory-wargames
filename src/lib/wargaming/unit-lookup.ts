import type { UnitView } from "@alpaca-software/40kdc-data";

/**
 * Optional autocomplete/reference layer over @alpaca-software/40kdc-data for
 * the Wargaming category. Points/squad size stay manually editable in the
 * form either way - these are suggestions, not a requirement, since the
 * dataset only covers Warhammer 40,000.
 *
 * Licensing / IP notes (see docs/legal/copyright-review.md):
 * - The feature is OPT-IN via NEXT_PUBLIC_ENABLE_40KDC_LOOKUP=true. When it
 *   is off, the dataset (~14 MB of JS) is never imported, so a public build
 *   neither downloads nor redistributes third-party game data.
 * - When it is on, the UI must show "Powered by 40kdc-data" + a link
 *   (package licence) and the Games Workshop trademark disclaimer.
 */
export interface WargamingUnitSuggestion {
  id: string;
  name: string;
  factionName?: string;
  suggestedPoints?: number;
  suggestedSquadSize?: number;
}

type FortyKdcModule = typeof import("@alpaca-software/40kdc-data");

/**
 * Literal `process.env.NEXT_PUBLIC_*` read on purpose: Next.js inlines it at
 * build time, which lets the bundler drop the dynamic import below (and the
 * dataset chunk) when the flag is off.
 */
export function isFortyKdcLookupEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_40KDC_LOOKUP === "true";
}

let datasetPromise: Promise<FortyKdcModule> | null = null;

/**
 * The dataset module, imported on first use and shared by the lookup and
 * the My collections points. Null when the integration is disabled.
 */
export function loadFortyKdcDataset(): Promise<FortyKdcModule> | null {
  if (process.env.NEXT_PUBLIC_ENABLE_40KDC_LOOKUP !== "true") return null;
  datasetPromise ??= import("@alpaca-software/40kdc-data").catch((error) => {
    // Let a later call retry (e.g. a chunk that failed to download).
    datasetPromise = null;
    throw error;
  });
  return datasetPromise;
}

export function toSuggestion(
  dataset: Pick<FortyKdcModule, "baseUnitPoints" | "pointsTierMissing">,
  unit: UnitView,
): WargamingUnitSuggestion {
  const modelCount = unit.raw.model_count?.min;
  const hasPointsData = (unit.raw.points?.length ?? 0) > 0;
  const suggestedPoints =
    modelCount != null &&
    hasPointsData &&
    !dataset.pointsTierMissing(unit.raw, modelCount)
      ? dataset.baseUnitPoints(unit.raw, modelCount)
      : undefined;

  return {
    id: unit.id,
    name: unit.name,
    factionName: unit.faction?.name,
    suggestedPoints,
    suggestedSquadSize: modelCount,
  };
}

export const MIN_UNIT_QUERY_LENGTH = 2;

/**
 * Diacritic/punctuation-insensitive name search, capped to `limit` results.
 * Resolves to [] when the feature is disabled or the query is too short.
 */
export async function searchWargamingUnits(
  query: string,
  limit = 8,
): Promise<WargamingUnitSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < MIN_UNIT_QUERY_LENGTH) return [];
  const pending = loadFortyKdcDataset();
  if (!pending) return [];
  const dataset = await pending;
  return dataset.units
    .findAll(trimmed)
    .slice(0, limit)
    .map((unit) => toSuggestion(dataset, unit));
}

export async function getWargamingUnitById(
  id: string,
): Promise<WargamingUnitSuggestion | undefined> {
  const pending = loadFortyKdcDataset();
  if (!pending) return undefined;
  const dataset = await pending;
  const unit = dataset.units.getAny(id);
  return unit ? toSuggestion(dataset, unit) : undefined;
}
