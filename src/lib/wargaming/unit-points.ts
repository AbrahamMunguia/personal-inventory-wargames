import type { GameVersion, Unit } from "@alpaca-software/40kdc-data";
import {
  FORTYKDC_FACTION_ALIASES,
  FORTYKDC_UNIT_ALIASES,
} from "@/config/fortykdc";
import { loadFortyKdcDataset } from "./unit-lookup";

/**
 * Prices the owner's Warhammer 40,000 models with the current edition's
 * points from @alpaca-software/40kdc-data, for My collections.
 *
 * Only the datasheet's base cost counts: no wargear surcharges,
 * enhancements, allied/detachment pricing or "Nth copy costs more" rules.
 * Every copy is priced as if it were the first one in an army.
 *
 * Models in the inventory carry only a name/faction (no dataset id), so
 * they are matched by name - see src/config/fortykdc.ts for the rules and
 * the hand-written aliases.
 */

export interface DatasetUnitPoints {
  /** Dataset unit id the model matched. */
  unitId: string;
  /** Datasheet name, which may differ from the model's name. */
  unitName: string;
  /** Base points for one copy (one squad of `modelCount`). */
  points: number;
  /** Model count the points were taken for. */
  modelCount: number;
}

export interface UnitPointsQuery {
  name: string;
  faction?: string;
  squadSize?: number;
  /** Dataset id picked in the model form, when there is one. */
  externalUnitId?: string;
}

export interface PointsEdition {
  /** e.g. "11th". */
  edition: string;
  /** Date of the newest points/rules update in the dataset (YYYY-MM-DD). */
  effectiveDate: string;
}

export interface UnitPointsResolver {
  edition?: PointsEdition;
  resolve(query: UnitPointsQuery): DatasetUnitPoints | undefined;
}

interface PointsUnitView {
  id: string;
  name: string;
  raw: Unit;
}

/** The slice of the 40kdc module this file needs (easy to fake in tests). */
export interface PointsDataset {
  units: { readonly all: readonly PointsUnitView[] };
  factions: { readonly all: readonly { id: string; name: string }[] };
  dataset: { readonly gameVersions: readonly GameVersion[] };
  normalizeName(input: string): string;
  baseUnitPoints(unit: Unit, modelCount: number, ordinal?: number): number;
  pointsTierMissing(unit: Unit, modelCount: number, ordinal?: number): boolean;
}

function pushTo<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

/** "Intercessors" → ["intercessors", "intercessors squad", "intercessor", "intercessor squad"]. */
function nameVariants(normalized: string): string[] {
  const variants = [normalized, `${normalized} squad`];
  if (normalized.endsWith("s")) {
    const singular = normalized.slice(0, -1);
    variants.push(singular, `${singular} squad`);
  }
  return variants;
}

function latestEdition(versions: readonly GameVersion[]): PointsEdition | undefined {
  const latest = [...versions].sort((a, b) =>
    a.effective_date.localeCompare(b.effective_date),
  ).at(-1);
  return latest
    ? { edition: latest.edition, effectiveDate: latest.effective_date }
    : undefined;
}

/** Base cost of one copy, without upgrades. Undefined when it has no price. */
function basePoints(
  dataset: PointsDataset,
  unit: Unit,
  squadSize: number | undefined,
): { points: number; modelCount: number } | undefined {
  if (!unit.points?.length) return undefined;
  const minimum = unit.model_count?.min ?? 1;
  // A squad size the datasheet cannot field (e.g. two units' worth in one
  // entry) falls back to the minimum unit.
  const modelCount =
    squadSize != null && squadSize > 0 && !dataset.pointsTierMissing(unit, squadSize, 1)
      ? squadSize
      : minimum;
  if (dataset.pointsTierMissing(unit, modelCount, 1)) return undefined;
  const points = dataset.baseUnitPoints(unit, modelCount, 1);
  return points > 0 ? { points, modelCount } : undefined;
}

export function createUnitPointsResolver(
  dataset: PointsDataset,
): UnitPointsResolver {
  const normalize = (value: string) => dataset.normalizeName(value);

  const byName = new Map<string, PointsUnitView[]>();
  const byId = new Map<string, PointsUnitView[]>();
  for (const unit of dataset.units.all) {
    pushTo(byName, normalize(unit.name), unit);
    pushTo(byId, unit.id, unit);
  }

  const unitAliases = new Map(
    Object.entries(FORTYKDC_UNIT_ALIASES).map(([name, id]) => [normalize(name), id]),
  );
  const factionAliases = new Map(
    Object.entries(FORTYKDC_FACTION_ALIASES).map(([name, ids]) => [normalize(name), ids]),
  );
  const factionIdsByName = new Map<string, string[]>();
  for (const faction of dataset.factions.all) {
    pushTo(factionIdsByName, normalize(faction.name), faction.id);
  }

  function preferredFactions(faction: string | undefined): readonly string[] {
    if (!faction?.trim()) return [];
    const key = normalize(faction);
    return factionAliases.get(key) ?? factionIdsByName.get(key) ?? [];
  }

  /**
   * Best datasheet for a model: one in the model's faction beats one from
   * another faction, then explicit ids/aliases beat derived names, then
   * current datasheets beat Legends.
   */
  function match(query: UnitPointsQuery): PointsUnitView | undefined {
    const normalized = normalize(query.name);
    const groups: PointsUnitView[][] = [];
    if (query.externalUnitId) groups.push(byId.get(query.externalUnitId) ?? []);
    const aliasId = unitAliases.get(normalized);
    if (aliasId) groups.push(byId.get(aliasId) ?? []);
    for (const variant of nameVariants(normalized)) {
      groups.push(byName.get(variant) ?? []);
    }

    const factions = preferredFactions(query.faction);
    const factionRank = (unit: PointsUnitView) => {
      const index = factions.indexOf(unit.raw.faction_id);
      return index === -1 ? factions.length : index;
    };

    let best: { unit: PointsUnitView; rank: [number, number, number] } | undefined;
    groups.forEach((group, order) => {
      for (const unit of group) {
        const rank: [number, number, number] = [
          factionRank(unit),
          order,
          unit.raw.is_legend ? 1 : 0,
        ];
        if (
          !best ||
          rank[0] < best.rank[0] ||
          (rank[0] === best.rank[0] &&
            (rank[1] < best.rank[1] ||
              (rank[1] === best.rank[1] && rank[2] < best.rank[2])))
        ) {
          best = { unit, rank };
        }
      }
    });
    return best?.unit;
  }

  const cache = new Map<string, DatasetUnitPoints | undefined>();

  return {
    edition: latestEdition(dataset.dataset.gameVersions),
    resolve(query) {
      const key = JSON.stringify([
        query.name,
        query.faction,
        query.squadSize,
        query.externalUnitId,
      ]);
      if (cache.has(key)) return cache.get(key);
      const unit = match(query);
      const priced = unit && basePoints(dataset, unit.raw, query.squadSize);
      const result =
        unit && priced
          ? { unitId: unit.id, unitName: unit.name, ...priced }
          : undefined;
      cache.set(key, result);
      return result;
    },
  };
}

let resolverPromise: Promise<UnitPointsResolver | null> | null = null;

/**
 * Loads the dataset (lazily, once) and builds the resolver. Resolves to null
 * when the 40kdc integration is disabled, so the page falls back to the
 * points typed on each model.
 */
export function loadUnitPointsResolver(): Promise<UnitPointsResolver | null> {
  resolverPromise ??= (async () => {
    const pending = loadFortyKdcDataset();
    if (!pending) return null;
    return createUnitPointsResolver(await pending);
  })().catch((error) => {
    resolverPromise = null;
    throw error;
  });
  return resolverPromise;
}
