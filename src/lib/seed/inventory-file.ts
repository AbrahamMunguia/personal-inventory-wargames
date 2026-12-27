import { z } from "zod";
import type { ModelDefinitionInput } from "@/lib/domain/schemas";
import {
  WORKED_STATES,
  type Category,
  type ModelDefinition,
  type ModelInstance,
  type WorkedState,
} from "@/lib/domain/types";
import {
  entrySchemaFor,
  INVENTORY_FILE_VERSION,
  inventoryDefaultsSchema,
  type FreestyleInventoryEntry,
  type InventoryEntry,
  type InventoryFile,
  type ScaleInventoryEntry,
  type WargamingInventoryEntry,
} from "./inventory-entry";

/**
 * Reading, matching and writing src/data/inventory.json. The file's shape is
 * defined by the `InventoryFile` / `InventoryEntry` types in
 * inventory-entry.ts.
 */

export const INVENTORY_SCHEMA_PATH = "./inventory.schema.json";

type Resolved<Entry, C extends Category> = Omit<
  Entry,
  "category" | "ongoing" | WorkedState
> & {
  category: C;
  /** Copies at each stage; the rest of `quantity` is Unbuilt. */
  progress: Record<WorkedState, number>;
  /** Stable natural key used to match the entry against existing data. */
  key: string;
};

/** An entry after validation, with defaults applied. */
export type ResolvedInventoryEntry =
  | Resolved<WargamingInventoryEntry, "wargaming">
  | Resolved<ScaleInventoryEntry, "scale">
  | Resolved<FreestyleInventoryEntry, "freestyle">;

function normalizeKeyPart(value: string | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

/** category|faction|unit, case/whitespace-insensitive. */
export function inventoryKey(input: {
  category: Category;
  faction?: string;
  unit: string;
}): string {
  return [input.category, input.faction, input.unit]
    .map(normalizeKeyPart)
    .join("|");
}

export function definitionInventoryKey(definition: ModelDefinition): string {
  return inventoryKey({
    category: definition.category,
    faction:
      definition.category === "wargaming"
        ? definition.wargaming.faction
        : undefined,
    unit: definition.name,
  });
}

export class InventoryFileError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid inventory file:\n- ${issues.join("\n- ")}`);
    this.name = "InventoryFileError";
  }
}

function describeIssues(prefix: string, error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = [prefix, ...issue.path.map(String)]
      .filter((part) => part !== "")
      .join(".");
    return `${path || "(root)"}: ${issue.message}`;
  });
}

const fileEnvelopeSchema = z
  .object({
    $schema: z.string().optional(),
    version: z.literal(INVENTORY_FILE_VERSION),
    defaults: inventoryDefaultsSchema.optional(),
    // Each entry is validated on its own below for precise error messages.
    entries: z.array(z.unknown()),
  })
  .strict();

function categoryOf(rawEntry: unknown): unknown {
  return rawEntry && typeof rawEntry === "object" && "category" in rawEntry
    ? (rawEntry as { category: unknown }).category
    : undefined;
}

/**
 * Validates the whole file and returns resolved entries, or throws
 * InventoryFileError listing every problem.
 */
export function parseInventoryFile(raw: unknown): ResolvedInventoryEntry[] {
  const file = fileEnvelopeSchema.safeParse(raw);
  if (!file.success) {
    throw new InventoryFileError(describeIssues("", file.error));
  }

  const defaultSystem = file.data.defaults?.system;
  const issues: string[] = [];
  const entries: ResolvedInventoryEntry[] = [];
  const seenKeys = new Map<string, number>();

  file.data.entries.forEach((rawEntry, index) => {
    const where = `entries.${index}`;
    const parsed = entrySchemaFor(categoryOf(rawEntry)).safeParse(rawEntry);
    if (!parsed.success) {
      issues.push(...describeIssues(where, parsed.error));
      return;
    }

    const entry: InventoryEntry = parsed.data;
    const category: Category = entry.category ?? "wargaming";
    const { building, painting, finished, ongoing, ...details } = entry;
    const progress: Record<WorkedState, number> = {
      building: building ?? 0,
      painting: (painting ?? 0) + (ongoing ?? 0),
      finished: finished ?? 0,
    };
    const worked = WORKED_STATES.reduce((sum, s) => sum + progress[s], 0);
    if (worked > entry.quantity) {
      issues.push(
        `${where}: ${WORKED_STATES.join(" + ")} (${worked}) exceeds quantity (${entry.quantity}).`,
      );
    }

    const faction = "faction" in entry ? entry.faction : undefined;
    const key = inventoryKey({ category, faction, unit: entry.unit });
    const firstIndex = seenKeys.get(key);
    if (firstIndex != null) {
      issues.push(
        `${where}: duplicates entries.${firstIndex} ("${entry.unit}") - merge them and add up the quantity.`,
      );
    }
    seenKeys.set(key, index);

    const resolved = { progress, key };
    if (details.category === "scale") {
      entries.push({ ...details, ...resolved, category: "scale" });
    } else if (details.category === "freestyle") {
      entries.push({ ...details, ...resolved, category: "freestyle" });
    } else {
      entries.push({
        ...details,
        ...resolved,
        category: "wargaming",
        system: details.system ?? defaultSystem,
      });
    }
  });

  if (issues.length > 0) throw new InventoryFileError(issues);
  return entries;
}

export function toDefinitionInput(
  entry: ResolvedInventoryEntry,
): ModelDefinitionInput {
  const common = { name: entry.unit, brand: entry.brand };
  if (entry.category === "scale") {
    return {
      ...common,
      category: "scale",
      scale: { scaleRatio: entry.scaleRatio },
    };
  }
  if (entry.category === "freestyle") {
    return {
      ...common,
      category: "freestyle",
      freestyle: entry.technique ? { technique: entry.technique } : undefined,
    };
  }
  const { faction, system, points, squadSize } = entry;
  return {
    ...common,
    category: "wargaming",
    wargaming: { faction, system, points, squadSize },
  };
}

function withoutUndefined<T extends object>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as T;
}

function definitionToEntry(
  definition: ModelDefinition,
  instances: ModelInstance[],
  defaultSystem: string | undefined,
): InventoryEntry {
  const progress: Partial<Record<WorkedState, number>> = {};
  for (const state of WORKED_STATES) {
    const count = instances.filter((i) => i.state === state).length;
    if (count > 0) progress[state] = count;
  }
  const quantity = instances.length;

  if (definition.category === "wargaming") {
    const { faction, system, points, squadSize } = definition.wargaming;
    // faction - unit - quantity first, for readability.
    return withoutUndefined<WargamingInventoryEntry>({
      faction: faction ?? "",
      unit: definition.name,
      quantity,
      system: system === defaultSystem ? undefined : system,
      points,
      squadSize,
      brand: definition.brand,
      ...progress,
    });
  }
  if (definition.category === "scale") {
    return withoutUndefined<ScaleInventoryEntry>({
      category: "scale",
      unit: definition.name,
      quantity,
      scaleRatio: definition.scale.scaleRatio,
      brand: definition.brand,
      ...progress,
    });
  }
  return withoutUndefined<FreestyleInventoryEntry>({
    category: "freestyle",
    unit: definition.name,
    quantity,
    technique: definition.freestyle?.technique,
    brand: definition.brand,
    ...progress,
  });
}

/** The system shared by every wargaming definition, if exactly one. */
function sharedWargamingSystem(
  definitions: ModelDefinition[],
): string | undefined {
  const systems = new Set<string | undefined>();
  for (const definition of definitions) {
    if (definition.category === "wargaming") {
      systems.add(definition.wargaming.system);
    }
  }
  return systems.size === 1 ? [...systems][0] : undefined;
}

/**
 * Builds an inventory file from what is stored in the browser, so the owner
 * can paste it over src/data/inventory.json and commit it. Round-trips
 * through parseInventoryFile. Wargaming models without a faction are
 * exported with `"faction": ""`, which the parser rejects on purpose - fill
 * it in before committing.
 */
export function buildInventoryFile(
  definitions: ModelDefinition[],
  instances: ModelInstance[],
): InventoryFile {
  const byDefinition = new Map<string, ModelInstance[]>();
  for (const instance of instances) {
    const list = byDefinition.get(instance.modelDefinitionId) ?? [];
    list.push(instance);
    byDefinition.set(instance.modelDefinitionId, list);
  }

  const system = sharedWargamingSystem(definitions);
  const entries = [...definitions]
    .sort((a, b) =>
      definitionInventoryKey(a).localeCompare(definitionInventoryKey(b)),
    )
    .map((definition) =>
      definitionToEntry(
        definition,
        byDefinition.get(definition.id) ?? [],
        system,
      ),
    );

  return {
    $schema: INVENTORY_SCHEMA_PATH,
    version: INVENTORY_FILE_VERSION,
    ...(system ? { defaults: { system } } : {}),
    entries,
  };
}
