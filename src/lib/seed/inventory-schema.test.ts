import { describe, it, expect } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { buildInventoryJsonSchema } from "./inventory-schema";

const SCHEMA_FILE = path.join(process.cwd(), "src/data/inventory.schema.json");

describe("src/data/inventory.schema.json", () => {
  it("is up to date with the InventoryFile schema", () => {
    const expected = `${JSON.stringify(buildInventoryJsonSchema(), null, 2)}\n`;
    if (process.env.UPDATE_INVENTORY_SCHEMA === "1") {
      writeFileSync(SCHEMA_FILE, expected);
    }
    // If this fails, run `npm run inventory:schema` and commit the result.
    expect(readFileSync(SCHEMA_FILE, "utf8")).toBe(expected);
  });
});
