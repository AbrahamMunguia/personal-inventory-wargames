import { COLLECTIONS, type CollectionId } from "@/config/collections";
import type {
  ModelDefinition,
  ModelInstance,
  ModelState,
} from "@/lib/domain/types";

/**
 * Pure view-model logic for the "My collections" page: which models belong
 * to which game, how they group by faction, and how search / state filter /
 * sorting apply. No React here so it is cheap to unit test.
 */

export type WargamingDefinition = Extract<
  ModelDefinition,
  { category: "wargaming" }
>;

export interface CollectionUnit {
  definition: WargamingDefinition;
  /** Trimmed faction, or undefined when the model has none. */
  faction?: string;
  /** Number of tracked copies (instances) of this model. */
  copies: number;
  /** The tracked copies themselves, oldest first (stable "Copy 1, 2, …" order). */
  instances: ModelInstance[];
  byState: Record<ModelState, number>;
  /** Points per unit as entered on the model. */
  points?: number;
  /** points × copies (0 when no points). */
  totalPoints: number;
  /** finished / copies, 0..1 (0 when there are no copies). */
  progress: number;
}

export interface FactionGroup {
  /** Stable id for tabs/anchors; NO_FACTION_KEY for models without one. */
  key: string;
  /** Display name; undefined = "no faction" bucket. */
  faction?: string;
  units: CollectionUnit[];
  totals: { units: number; copies: number; totalPoints: number };
}

export const SORT_FIELDS = [
  "name",
  "copies",
  "points",
  "totalPoints",
  "progress",
] as const;
export type SortField = (typeof SORT_FIELDS)[number];
export type SortDirection = "asc" | "desc";
export interface SortOption {
  field: SortField;
  direction: SortDirection;
}

export const DEFAULT_SORT: SortOption = { field: "name", direction: "asc" };

/** Natural direction when the user picks a field: A→Z for names, biggest first otherwise. */
export function defaultDirectionFor(field: SortField): SortDirection {
  return field === "name" ? "asc" : "desc";
}

export type StateFilter = ModelState | "all";

export interface CollectionFilters {
  query: string;
  state: StateFilter;
  sort: SortOption;
}

export const DEFAULT_FILTERS: CollectionFilters = {
  query: "",
  state: "all",
  sort: DEFAULT_SORT,
};

/** "Warhammer 40,000" → "warhammer40000". Ignores case, spaces, punctuation and accents. */
export function normalizeSystem(system: string | undefined): string {
  return (system ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const collectionBySystem = new Map<string, CollectionId>(
  COLLECTIONS.flatMap((collection) =>
    [collection.system, ...collection.aliases].map(
      (alias) => [normalizeSystem(alias), collection.id] as const,
    ),
  ),
);

export function collectionForSystem(
  system: string | undefined,
): CollectionId | undefined {
  return collectionBySystem.get(normalizeSystem(system));
}

function emptyByState(): Record<ModelState, number> {
  return { backlog: 0, ongoing: 0, finished: 0 };
}

/** All wargaming models of one collection, with their copy statistics. */
export function buildCollectionUnits(
  definitions: ModelDefinition[],
  instances: ModelInstance[],
  collectionId: CollectionId,
): CollectionUnit[] {
  const statsByDefinition = new Map<string, Record<ModelState, number>>();
  const instancesByDefinition = new Map<string, ModelInstance[]>();
  for (const instance of instances) {
    const stats =
      statsByDefinition.get(instance.modelDefinitionId) ?? emptyByState();
    stats[instance.state] += 1;
    statsByDefinition.set(instance.modelDefinitionId, stats);
    const list = instancesByDefinition.get(instance.modelDefinitionId) ?? [];
    list.push(instance);
    instancesByDefinition.set(instance.modelDefinitionId, list);
  }

  return definitions
    .filter(
      (definition): definition is WargamingDefinition =>
        definition.category === "wargaming" &&
        collectionForSystem(definition.wargaming.system) === collectionId,
    )
    .map((definition) => {
      const byState = statsByDefinition.get(definition.id) ?? emptyByState();
      const copies = byState.backlog + byState.ongoing + byState.finished;
      const points = definition.wargaming.points;
      return {
        definition,
        faction: definition.wargaming.faction?.trim() || undefined,
        copies,
        instances: [...(instancesByDefinition.get(definition.id) ?? [])].sort(
          (a, b) => a.createdAt.localeCompare(b.createdAt),
        ),
        byState,
        points,
        totalPoints: (points ?? 0) * copies,
        progress: copies > 0 ? byState.finished / copies : 0,
      };
    });
}

/** Number of models per collection, for the tab labels. */
export function countUnitsByCollection(
  definitions: ModelDefinition[],
): Record<CollectionId, number> {
  const counts = Object.fromEntries(
    COLLECTIONS.map((collection) => [collection.id, 0]),
  ) as Record<CollectionId, number>;
  for (const definition of definitions) {
    if (definition.category !== "wargaming") continue;
    const id = collectionForSystem(definition.wargaming.system);
    if (id) counts[id] += 1;
  }
  return counts;
}

function searchable(text: string | undefined): string {
  return (text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/**
 * Text search (every word must appear in the unit name, faction, brand or
 * linked dataset name) + state filter (unit has at least one copy in that
 * state).
 */
export function filterUnits(
  units: CollectionUnit[],
  { query, state }: Pick<CollectionFilters, "query" | "state">,
): CollectionUnit[] {
  const words = searchable(query).split(/\s+/).filter(Boolean);
  return units.filter((unit) => {
    if (state !== "all" && unit.byState[state] === 0) return false;
    if (words.length === 0) return true;
    const haystack = searchable(
      [
        unit.definition.name,
        unit.faction,
        unit.definition.brand,
        unit.definition.wargaming.externalUnitName,
      ].join(" "),
    );
    return words.every((word) => haystack.includes(word));
  });
}

const collator = new Intl.Collator(undefined, {
  sensitivity: "base",
  numeric: true,
});

function compareNames(a: CollectionUnit, b: CollectionUnit): number {
  return collator.compare(a.definition.name, b.definition.name);
}

function numericValue(unit: CollectionUnit, field: SortField): number | undefined {
  switch (field) {
    case "copies":
      return unit.copies;
    case "points":
      return unit.points;
    case "totalPoints":
      return unit.points == null ? undefined : unit.totalPoints;
    case "progress":
      return unit.copies > 0 ? unit.progress : undefined;
    default:
      return undefined;
  }
}

/**
 * Stable sort. Ties (and the "name" field) fall back to A→Z by name; units
 * with no value for the field (e.g. no points) always go last.
 */
export function sortUnits(
  units: CollectionUnit[],
  { field, direction }: SortOption,
): CollectionUnit[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...units].sort((a, b) => {
    if (field === "name") return sign * compareNames(a, b);
    const va = numericValue(a, field);
    const vb = numericValue(b, field);
    if (va == null && vb == null) return compareNames(a, b);
    if (va == null) return 1;
    if (vb == null) return -1;
    return va === vb ? compareNames(a, b) : sign * (va - vb);
  });
}

export const NO_FACTION_KEY = "__no-faction";

/** URL/tab-safe id for a faction ("Space Marines" → "space-marines"). */
export function factionKey(faction: string | undefined): string {
  const key = searchable(faction)
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return key || NO_FACTION_KEY;
}

/**
 * Groups units by faction (case-insensitive), factions A→Z, models without a
 * faction last. Unit order inside each group is preserved, so sort first.
 */
export function groupByFaction(units: CollectionUnit[]): FactionGroup[] {
  const groups = new Map<string, FactionGroup>();
  for (const unit of units) {
    const key = factionKey(unit.faction);
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        faction: unit.faction,
        units: [],
        totals: { units: 0, copies: 0, totalPoints: 0 },
      };
      groups.set(key, group);
    }
    group.units.push(unit);
    group.totals.units += 1;
    group.totals.copies += unit.copies;
    group.totals.totalPoints += unit.totalPoints;
  }

  return [...groups.values()].sort((a, b) => {
    if (!a.faction) return 1;
    if (!b.faction) return -1;
    return collator.compare(a.faction, b.faction);
  });
}

/** Everything the page needs for one collection tab. */
export function buildCollectionView(
  definitions: ModelDefinition[],
  instances: ModelInstance[],
  collectionId: CollectionId,
  filters: CollectionFilters,
): { total: number; groups: FactionGroup[] } {
  const units = buildCollectionUnits(definitions, instances, collectionId);
  const visible = sortUnits(filterUnits(units, filters), filters.sort);
  return { total: units.length, groups: groupByFaction(visible) };
}
