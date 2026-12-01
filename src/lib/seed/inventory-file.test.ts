import { describe, it, expect } from "vitest";
import realInventory from "@/data/inventory.json";
import {
  buildInventoryFile,
  InventoryFileError,
  inventoryKey,
  parseInventoryFile,
  parseInventoryLine,
} from "./inventory-file";
import type { ModelDefinition, ModelInstance } from "@/lib/domain/types";

describe("parseInventoryLine", () => {
  it("reads faction - name - quantity", () => {
    expect(parseInventoryLine("Space Marines - Repulsor Executioner - 3")).toEqual({
      faction: "Space Marines",
      name: "Repulsor Executioner",
      quantity: 3,
    });
  });

  it("reads name - quantity without a faction", () => {
    expect(parseInventoryLine("Lone bust - 1")).toEqual({
      name: "Lone bust",
      faction: undefined,
      quantity: 1,
    });
  });

  it("keeps extra separators inside the name", () => {
    expect(parseInventoryLine("Faction A - Tank - Mk II - 2")).toMatchObject({
      faction: "Faction A",
      name: "Tank - Mk II",
    });
  });

  it.each(["Just a name", "Faction - Name - three", "Faction - Name - -1", " - 2"])(
    "rejects %j",
    (line) => {
      expect(() => parseInventoryLine(line)).toThrow();
    },
  );
});

describe("parseInventoryFile", () => {
  it("applies defaults and normalizes lines and objects", () => {
    const items = parseInventoryFile({
      version: 1,
      defaults: { category: "wargaming", system: "Skirmish" },
      items: [
        "Faction A - Rifle Squad - 3",
        { name: "Hero", faction: "Faction A", quantity: 2, finished: 1, points: 80 },
        { name: "Tank", category: "scale", scaleRatio: "1:35", quantity: 1 },
      ],
    });

    expect(items).toHaveLength(3);
    expect(items[0]).toMatchObject({
      name: "Rifle Squad",
      faction: "Faction A",
      quantity: 3,
      category: "wargaming",
      system: "Skirmish",
      ongoing: 0,
      finished: 0,
      key: "wargaming|faction a|rifle squad",
    });
    expect(items[1]).toMatchObject({ finished: 1, points: 80 });
    expect(items[2]).toMatchObject({ category: "scale", key: "scale||tank" });
  });

  it("defaults the category to wargaming", () => {
    expect(parseInventoryFile({ version: 1, items: ["X - 1"] })[0].category).toBe(
      "wargaming",
    );
  });

  it("collects every problem in one error", () => {
    try {
      parseInventoryFile({
        version: 1,
        items: [
          "bad line",
          { name: "A", quantity: 1, finished: 2 },
          { name: "B", category: "scale", quantity: 1 },
          "F - C - 1",
          "f -   c  - 2",
        ],
      });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(InventoryFileError);
      const issues = (error as InventoryFileError).issues.join("\n");
      expect(issues).toMatch(/items\.0/);
      expect(issues).toMatch(/exceeds quantity/);
      expect(issues).toMatch(/scaleRatio/);
      expect(issues).toMatch(/duplicates items\.3/);
    }
  });

  it("rejects unknown versions", () => {
    expect(() => parseInventoryFile({ version: 2, items: [] })).toThrow(InventoryFileError);
  });
});

describe("src/data/inventory.json", () => {
  it("is a valid inventory file", () => {
    expect(() => parseInventoryFile(realInventory)).not.toThrow();
  });
});

describe("inventoryKey", () => {
  it("ignores case and extra whitespace", () => {
    expect(inventoryKey({ category: "wargaming", faction: " Faction  A", name: "Rifle SQUAD " })).toBe(
      inventoryKey({ category: "wargaming", faction: "faction a", name: "rifle squad" }),
    );
  });
});

describe("buildInventoryFile", () => {
  const ts = "2026-01-01T00:00:00.000Z";
  const definitions: ModelDefinition[] = [
    {
      id: "w1",
      name: "Rifle Squad",
      category: "wargaming",
      wargaming: { faction: "Faction A", system: "Skirmish" },
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "w2",
      name: "Hero",
      category: "wargaming",
      wargaming: { faction: "Faction A", system: "Skirmish", points: 80 },
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: "s1",
      name: "Tank",
      category: "scale",
      scale: { scaleRatio: "1:35" },
      brand: "Some brand",
      createdAt: ts,
      updatedAt: ts,
    },
  ];
  const instance = (id: string, defId: string, state: ModelInstance["state"]): ModelInstance => ({
    id,
    modelDefinitionId: defId,
    state,
    createdAt: ts,
    updatedAt: ts,
  });
  const instances = [
    instance("a", "w1", "backlog"),
    instance("b", "w1", "backlog"),
    instance("c", "w2", "finished"),
    instance("d", "s1", "ongoing"),
  ];

  it("uses compact lines when possible and objects otherwise", () => {
    const file = buildInventoryFile(definitions, instances);
    expect(file.defaults).toEqual({ category: "wargaming", system: "Skirmish" });
    expect(file.items).toEqual([
      { name: "Tank", quantity: 1, brand: "Some brand", category: "scale", scaleRatio: "1:35", ongoing: 1 },
      { name: "Hero", quantity: 1, faction: "Faction A", points: 80, finished: 1 },
      "Faction A - Rifle Squad - 2",
    ]);
  });

  it("round-trips through parseInventoryFile", () => {
    const items = parseInventoryFile(buildInventoryFile(definitions, instances));
    const byName = Object.fromEntries(items.map((item) => [item.name, item]));
    expect(byName["Rifle Squad"]).toMatchObject({ quantity: 2, system: "Skirmish", faction: "Faction A" });
    expect(byName.Hero).toMatchObject({ quantity: 1, finished: 1, points: 80, system: "Skirmish" });
    expect(byName.Tank).toMatchObject({ category: "scale", scaleRatio: "1:35", ongoing: 1, brand: "Some brand" });
  });

  it("does not set a default system when wargaming systems differ", () => {
    const mixed: ModelDefinition[] = [
      definitions[0],
      { ...definitions[1], wargaming: { faction: "Faction A", system: "Other" } } as ModelDefinition,
    ];
    const file = buildInventoryFile(mixed, []);
    expect(file.defaults).toEqual({ category: "wargaming" });
    expect(file.items).toContainEqual({ name: "Hero", quantity: 0, faction: "Faction A", system: "Other" });
  });
});
