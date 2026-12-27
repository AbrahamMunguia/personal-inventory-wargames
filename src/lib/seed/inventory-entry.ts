import { z } from "zod";

/**
 * Canonical shape of the personal inventory file (src/data/inventory.json).
 *
 * Every entry is "faction - unit - quantity":
 *
 *   { "faction": "Space Marines", "unit": "Repulsor Executioner", "quantity": 3 }
 *
 * `quantity` = how many copies (boxes/kits) you own; each copy becomes one
 * tracked instance in the app. Everything else is optional.
 *
 * The TypeScript types below are the contract. The zod schemas validate the
 * JSON at runtime and are checked against these types at compile time (see
 * the `TypesMatch` assertions at the bottom), and src/data/inventory.schema.json
 * is generated from them for editor autocomplete/validation.
 */

export const INVENTORY_FILE_VERSION = 1;

interface InventoryEntryBase {
  /** Unit / model / kit name, e.g. "Repulsor Executioner". */
  unit: string;
  /** Copies (boxes/kits) owned. Each one is tracked separately. */
  quantity: number;
  brand?: string;
  /**
   * Of `quantity`, how many copies are at each stage. Copies not counted here
   * are Unbuilt.
   */
  building?: number;
  painting?: number;
  finished?: number;
  /** Old name of `painting`, still read so earlier exports keep working. */
  ongoing?: number;
}

/** Default kind of entry: a wargaming unit. `category` may be omitted. */
export interface WargamingInventoryEntry extends InventoryEntryBase {
  category?: "wargaming";
  /** Army / faction, e.g. "Space Marines". */
  faction: string;
  /** Game system; falls back to `defaults.system`. */
  system?: string;
  points?: number;
  /** Miniatures per box/squad, e.g. 5. */
  squadSize?: number;
  /**
   * Earlier, more generic names (same faction) this unit used to be listed
   * under. Copies already stored under them are moved here, not duplicated.
   */
  splitFrom?: string[];
}

export interface ScaleInventoryEntry extends InventoryEntryBase {
  category: "scale";
  /** e.g. "1:35". */
  scaleRatio: string;
}

export interface FreestyleInventoryEntry extends InventoryEntryBase {
  category: "freestyle";
  /** e.g. "3D printed", "sculpted". */
  technique?: string;
}

/** One line of your collection. */
export type InventoryEntry =
  | WargamingInventoryEntry
  | ScaleInventoryEntry
  | FreestyleInventoryEntry;

export interface InventoryDefaults {
  /** Game system applied to wargaming entries that don't set one. */
  system?: string;
}

export interface InventoryFile {
  /** Path to the JSON Schema, for editors. */
  $schema?: string;
  version: typeof INVENTORY_FILE_VERSION;
  defaults?: InventoryDefaults;
  entries: InventoryEntry[];
}

// ---------------------------------------------------------------------------
// Runtime schemas (kept in lockstep with the types above).

const text = z.string().trim().min(1);
const count = z.number().int().min(0).max(999);

const entryBaseShape = {
  unit: text.describe("Unit / model / kit name"),
  quantity: count.describe("Copies (boxes/kits) owned"),
  brand: text.optional(),
  building: count.optional().describe("Copies being built"),
  painting: count.optional().describe("Copies being painted"),
  finished: count.optional().describe("Copies already finished"),
  ongoing: count.optional().describe("Old name of `painting`"),
};

export const wargamingEntrySchema = z
  .object({
    ...entryBaseShape,
    category: z.literal("wargaming").optional(),
    faction: text.describe("Army / faction"),
    system: text.optional(),
    points: count.optional(),
    squadSize: z.number().int().min(1).max(999).optional(),
    splitFrom: z
      .array(text)
      .min(1)
      .optional()
      .describe("Earlier generic names whose stored copies move here"),
  })
  .strict();

export const scaleEntrySchema = z
  .object({
    ...entryBaseShape,
    category: z.literal("scale"),
    scaleRatio: text.describe('e.g. "1:35"'),
  })
  .strict();

export const freestyleEntrySchema = z
  .object({
    ...entryBaseShape,
    category: z.literal("freestyle"),
    technique: text.optional(),
  })
  .strict();

export const inventoryEntrySchema = z.union([
  wargamingEntrySchema,
  scaleEntrySchema,
  freestyleEntrySchema,
]);

export const inventoryDefaultsSchema = z
  .object({ system: text.optional() })
  .strict();

export const inventoryFileSchema = z
  .object({
    $schema: z.string().optional(),
    version: z.literal(INVENTORY_FILE_VERSION),
    defaults: inventoryDefaultsSchema.optional(),
    entries: z.array(inventoryEntrySchema),
  })
  .strict();

/** Picks the schema for an entry by its (defaulted) category. */
export function entrySchemaFor(category: unknown) {
  if (category === "scale") return scaleEntrySchema;
  if (category === "freestyle") return freestyleEntrySchema;
  return wargamingEntrySchema;
}

// ---------------------------------------------------------------------------
// Compile-time guarantee that schemas and types describe the same shape.

type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

export const TypesMatch: {
  entry: Equals<z.input<typeof inventoryEntrySchema>, InventoryEntry>;
  file: Equals<z.input<typeof inventoryFileSchema>, InventoryFile>;
} = { entry: true, file: true };
