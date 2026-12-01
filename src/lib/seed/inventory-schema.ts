import { z } from "zod";
import { inventoryFileSchema } from "./inventory-entry";

/**
 * JSON Schema for src/data/inventory.json, generated from the zod schema so
 * editors (VS Code etc.) autocomplete `faction` / `unit` / `quantity` and
 * flag mistakes while typing. Regenerate with `npm run inventory:schema`.
 */
export function buildInventoryJsonSchema() {
  return {
    ...z.toJSONSchema(inventoryFileSchema, { io: "input" }),
    title: "Backlog Bench inventory",
    description:
      'Your collection. Each entry is "faction - unit - quantity"; see docs/features/inventory-file.md.',
  };
}
