import {
  units,
  baseUnitPoints,
  pointsTierMissing,
  type UnitView,
} from "@alpaca-software/40kdc-data";

/**
 * Optional autocomplete/reference layer over @alpaca-software/40kdc-data for
 * the Wargaming category. Points/squad size stay manually editable in the
 * form either way - these are suggestions, not a requirement, since the
 * dataset only covers Warhammer 40,000.
 */
export interface WargamingUnitSuggestion {
  id: string;
  name: string;
  factionName?: string;
  suggestedPoints?: number;
  suggestedSquadSize?: number;
}

function toSuggestion(unit: UnitView): WargamingUnitSuggestion {
  const modelCount = unit.raw.model_count?.min;
  const hasPointsData = (unit.raw.points?.length ?? 0) > 0;
  const suggestedPoints =
    modelCount != null &&
    hasPointsData &&
    !pointsTierMissing(unit.raw, modelCount)
      ? baseUnitPoints(unit.raw, modelCount)
      : undefined;

  return {
    id: unit.id,
    name: unit.name,
    factionName: unit.faction?.name,
    suggestedPoints,
    suggestedSquadSize: modelCount,
  };
}

/** Diacritic/punctuation-insensitive name search, capped to `limit` results. */
export function searchWargamingUnits(
  query: string,
  limit = 8,
): WargamingUnitSuggestion[] {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  return units.findAll(trimmed).slice(0, limit).map(toSuggestion);
}

export function getWargamingUnitById(
  id: string,
): WargamingUnitSuggestion | undefined {
  const unit = units.getAny(id);
  return unit ? toSuggestion(unit) : undefined;
}
