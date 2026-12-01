import { z } from "zod";
import { categorySchema, type ModelDefinitionInput } from "@/lib/domain/schemas";
import type {
  Category,
  ModelDefinition,
  ModelInstance,
} from "@/lib/domain/types";

/**
 * Personal inventory file (src/data/inventory.json).
 *
 * The owner keeps their collection in this file; the app preloads it into
 * IndexedDB on start (see apply-seed.ts). Each entry of `items` is either a
 * compact line or a full object:
 *
 *   "Space Marines - Repulsor Executioner - 3"   faction - name - quantity
 *   "Lone bust - 1"                              name - quantity
 *   { "name": "...", "faction": "...", "quantity": 3, "finished": 1, ... }
 *
 * `quantity` = how many copies (boxes/kits) you own; each copy becomes one
 * tracked instance. `ongoing` / `finished` say how many of those copies are
 * already in that state; the rest start in the backlog.
 */

export const INVENTORY_FILE_VERSION = 1;

const optionalText = z.string().trim().min(1).optional();
const count = z.number().int().min(0).max(999);

const itemFieldsSchema = z.object({
  name: z.string().trim().min(1, "name is required"),
  quantity: count,
  category: categorySchema.optional(),
  faction: optionalText,
  system: optionalText,
  brand: optionalText,
  points: count.optional(),
  squadSize: z.number().int().min(1).max(999).optional(),
  scaleRatio: optionalText,
  technique: optionalText,
  ongoing: count.optional(),
  finished: count.optional(),
});

export type InventoryItemFields = z.infer<typeof itemFieldsSchema>;

const defaultsSchema = itemFieldsSchema
  .pick({ category: true, faction: true, system: true, brand: true })
  .partial();

const LINE_SEPARATOR = " - ";

/**
 * "Faction - Name - 3" → { faction, name, quantity }. The last segment is the
 * quantity, the first (when there are 3+) is the faction, and anything in
 * between is the name - so names may themselves contain " - ".
 */
export function parseInventoryLine(line: string): {
  name: string;
  faction?: string;
  quantity: number;
} {
  const parts = line.split(LINE_SEPARATOR).map((part) => part.trim());
  if (parts.length < 2) {
    throw new Error(
      `"${line}" must look like "Faction - Name - Quantity" or "Name - Quantity".`,
    );
  }
  const quantityText = parts.pop() as string;
  if (!/^\d+$/.test(quantityText)) {
    throw new Error(`"${line}" must end with a whole-number quantity.`);
  }
  const faction = parts.length >= 2 ? parts.shift() : undefined;
  const name = parts.join(LINE_SEPARATOR);
  if (!name || faction === "") {
    throw new Error(`"${line}" has an empty faction or name.`);
  }
  return { name, faction, quantity: Number(quantityText) };
}

export const inventoryFileSchema = z.object({
  $schema: z.string().optional(),
  version: z.literal(INVENTORY_FILE_VERSION),
  defaults: defaultsSchema.optional(),
  // Validated one by one in parseInventoryFile so every bad item is reported.
  items: z.array(z.union([z.string(), z.record(z.string(), z.unknown())])),
});

export type InventoryFile = z.input<typeof inventoryFileSchema>;

/** A validated item with defaults applied - what the seeder works with. */
export interface InventoryItem extends InventoryItemFields {
  category: Category;
  ongoing: number;
  finished: number;
  /** Stable natural key used to match the item against existing data. */
  key: string;
}

function normalizeKeyPart(value: string | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

/** category|faction|name, case/whitespace-insensitive. */
export function inventoryKey(input: {
  category: Category;
  faction?: string;
  name: string;
}): string {
  return [input.category, input.faction, input.name]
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
    name: definition.name,
  });
}

export class InventoryFileError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid inventory file:\n- ${issues.join("\n- ")}`);
    this.name = "InventoryFileError";
  }
}

/** Validates the whole file and returns resolved items, or throws InventoryFileError. */
export function parseInventoryFile(raw: unknown): InventoryItem[] {
  const file = inventoryFileSchema.safeParse(raw);
  if (!file.success) {
    throw new InventoryFileError(
      file.error.issues.map(
        (issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`,
      ),
    );
  }

  const defaults = file.data.defaults ?? {};
  const issues: string[] = [];
  const items: InventoryItem[] = [];
  const seenKeys = new Map<string, number>();

  file.data.items.forEach((rawItem, index) => {
    let fromLine: Record<string, unknown>;
    try {
      fromLine =
        typeof rawItem === "string" ? parseInventoryLine(rawItem) : rawItem;
    } catch (error) {
      issues.push(`items.${index}: ${(error as Error).message}`);
      return;
    }
    const parsed = itemFieldsSchema.safeParse({ ...defaults, ...fromLine });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        issues.push(`items.${index}.${issue.path.join(".")}: ${issue.message}`);
      }
      return;
    }
    const fields = parsed.data;
    const category = fields.category ?? "wargaming";
    const ongoing = fields.ongoing ?? 0;
    const finished = fields.finished ?? 0;

    if (ongoing + finished > fields.quantity) {
      issues.push(
        `items.${index}: ongoing + finished (${ongoing + finished}) exceeds quantity (${fields.quantity}).`,
      );
    }
    if (category === "scale" && !fields.scaleRatio) {
      issues.push(`items.${index}: scale items need a "scaleRatio".`);
    }

    const key = inventoryKey({
      category,
      faction: category === "wargaming" ? fields.faction : undefined,
      name: fields.name,
    });
    const firstIndex = seenKeys.get(key);
    if (firstIndex != null) {
      issues.push(
        `items.${index}: duplicates items.${firstIndex} ("${fields.name}") - merge them and add up the quantity.`,
      );
    }
    seenKeys.set(key, index);

    items.push({ ...fields, category, ongoing, finished, key });
  });

  if (issues.length > 0) throw new InventoryFileError(issues);
  return items;
}

export function toDefinitionInput(item: InventoryItem): ModelDefinitionInput {
  const common = { name: item.name, brand: item.brand };
  if (item.category === "scale") {
    return {
      ...common,
      category: "scale",
      scale: { scaleRatio: item.scaleRatio ?? "" },
    };
  }
  if (item.category === "wargaming") {
    return {
      ...common,
      category: "wargaming",
      wargaming: {
        faction: item.faction,
        system: item.system,
        points: item.points,
        squadSize: item.squadSize,
      },
    };
  }
  return {
    ...common,
    category: "freestyle",
    freestyle: item.technique ? { technique: item.technique } : undefined,
  };
}

type ExportedItem = string | Record<string, string | number>;

function definitionToExportItem(
  definition: ModelDefinition,
  instances: ModelInstance[],
  defaultSystem: string | undefined,
): ExportedItem {
  const quantity = instances.length;
  const ongoing = instances.filter((i) => i.state === "ongoing").length;
  const finished = instances.filter((i) => i.state === "finished").length;

  const item: Record<string, string | number | undefined> = {
    name: definition.name,
    quantity,
    brand: definition.brand,
  };
  if (definition.category !== "wargaming") item.category = definition.category;

  if (definition.category === "wargaming") {
    const { faction, system, points, squadSize } = definition.wargaming;
    Object.assign(item, {
      faction,
      // Omit when it matches the file-level default.
      system: system === defaultSystem ? undefined : system,
      points,
      squadSize,
    });
  } else if (definition.category === "scale") {
    item.scaleRatio = definition.scale.scaleRatio;
  } else {
    item.technique = definition.freestyle?.technique;
  }
  if (ongoing > 0) item.ongoing = ongoing;
  if (finished > 0) item.finished = finished;

  const compact = Object.fromEntries(
    Object.entries(item).filter(([, value]) => value !== undefined),
  ) as Record<string, string | number>;

  // Prefer the human-friendly line when it carries everything.
  const fitsLine =
    definition.category === "wargaming" &&
    Object.keys(compact).every((key) =>
      ["name", "quantity", "faction"].includes(key),
    ) &&
    !definition.name.includes(LINE_SEPARATOR) &&
    !String(compact.faction ?? "").includes(LINE_SEPARATOR);

  if (!fitsLine) return compact;
  return compact.faction
    ? [compact.faction, definition.name, quantity].join(LINE_SEPARATOR)
    : [definition.name, quantity].join(LINE_SEPARATOR);
}

/**
 * The wargaming system shared by every wargaming definition, if there is
 * exactly one - only then can it safely become a file default.
 */
function sharedWargamingSystem(
  definitions: ModelDefinition[],
): string | undefined {
  const systems = new Set(
    definitions
      .filter((definition) => definition.category === "wargaming")
      .map((definition) =>
        definition.category === "wargaming"
          ? definition.wargaming.system
          : undefined,
      ),
  );
  if (systems.size !== 1) return undefined;
  return [...systems][0];
}

/**
 * Builds an inventory file from what is currently stored in the browser, so
 * the owner can paste it over src/data/inventory.json and commit it.
 * Round-trips: parseInventoryFile(buildInventoryFile(...)) describes the same
 * definitions, quantities and states.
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
  const items = [...definitions]
    .sort((a, b) =>
      definitionInventoryKey(a).localeCompare(definitionInventoryKey(b)),
    )
    .map((definition) =>
      definitionToExportItem(
        definition,
        byDefinition.get(definition.id) ?? [],
        system,
      ),
    );

  return {
    version: INVENTORY_FILE_VERSION,
    defaults: { category: "wargaming", ...(system ? { system } : {}) },
    items,
  };
}
