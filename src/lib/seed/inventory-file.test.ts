import { describe, it, expect } from "vitest";
import realInventory from "@/data/inventory.json";
import {
  buildInventoryFile,
  InventoryFileError,
  inventoryKey,
  parseInventoryFile,
} from "./inventory-file";
import type { InventoryFile } from "./inventory-entry";
import type { ModelDefinition, ModelInstance } from "@/lib/domain/types";

function issuesOf(raw: unknown): string {
  try {
    parseInventoryFile(raw);
  } catch (error) {
    expect(error).toBeInstanceOf(InventoryFileError);
    return (error as InventoryFileError).issues.join("\n");
  }
  throw new Error("expected the file to be invalid");
}

describe("parseInventoryFile", () => {
  it("reads faction - unit - quantity entries and applies the default system", () => {
    const file: InventoryFile = {
      version: 1,
      defaults: { system: "Skirmish" },
      entries: [
        { faction: "Faction A", unit: "Rifle Squad", quantity: 3 },
        { faction: "Faction A", unit: "Hero", quantity: 2, finished: 1, points: 80, system: "Other" },
        { category: "scale", unit: "Tank", scaleRatio: "1:35", quantity: 1 },
        { category: "freestyle", unit: "Bust", quantity: 1, technique: "Sculpted" },
      ],
    };
    const entries = parseInventoryFile(file);

    expect(entries[0]).toEqual({
      faction: "Faction A",
      unit: "Rifle Squad",
      quantity: 3,
      category: "wargaming",
      system: "Skirmish",
      progress: { building: 0, painting: 0, finished: 0 },
      key: "wargaming|faction a|rifle squad",
    });
    expect(entries[1]).toMatchObject({ progress: { finished: 1 }, points: 80, system: "Other" });
    expect(entries[2]).toMatchObject({ category: "scale", key: "scale||tank" });
    expect(entries[3]).toMatchObject({ category: "freestyle", technique: "Sculpted" });
  });

  it("requires faction, unit and quantity on wargaming entries", () => {
    const issues = issuesOf({
      version: 1,
      entries: [{ unit: "No faction", quantity: 1 }, { faction: "F", quantity: 1 }, { faction: "F", unit: "U" }],
    });
    expect(issues).toMatch(/entries\.0\.faction/);
    expect(issues).toMatch(/entries\.1\.unit/);
    expect(issues).toMatch(/entries\.2\.quantity/);
  });

  it("rejects unknown keys such as the old `name` field", () => {
    expect(issuesOf({ version: 1, entries: [{ faction: "F", name: "U", quantity: 1 }] })).toMatch(
      /entries\.0/,
    );
  });

  it("rejects the old compact string lines", () => {
    expect(
      issuesOf({ version: 1, entries: ["Space Marines - Repulsor Executioner - 3"] }),
    ).toMatch(/entries\.0/);
  });

  it("collects every problem in one error", () => {
    const issues = issuesOf({
      version: 1,
      entries: [
        { faction: "F", unit: "A", quantity: 1, finished: 2 },
        { category: "scale", unit: "B", quantity: 1 },
        { faction: "F", unit: "C", quantity: 1 },
        { faction: "f ", unit: "  c", quantity: 2 },
        { faction: "F", unit: "D", quantity: -1 },
      ],
    });
    expect(issues).toMatch(/exceeds quantity/);
    expect(issues).toMatch(/entries\.1\.scaleRatio/);
    expect(issues).toMatch(/entries\.3: duplicates entries\.2/);
    expect(issues).toMatch(/entries\.4\.quantity/);
  });

  it("rejects unknown versions and a missing entries list", () => {
    expect(issuesOf({ version: 2, entries: [] })).toMatch(/version/);
    expect(issuesOf({ version: 1 })).toMatch(/entries/);
  });
});

describe("stage counts", () => {
  it("reads the old `ongoing` count as painting", () => {
    const [entry] = parseInventoryFile({
      version: 1,
      entries: [{ faction: "F", unit: "A", quantity: 3, ongoing: 1, finished: 1 }],
    });
    expect(entry.progress).toEqual({ building: 0, painting: 1, finished: 1 });
    expect(entry).not.toHaveProperty("ongoing");
  });

  it("rejects more copies at a stage than are owned", () => {
    expect(
      issuesOf({
        version: 1,
        entries: [{ faction: "F", unit: "A", quantity: 2, building: 2, painting: 1 }],
      }),
    ).toMatch(/exceeds quantity/);
  });
});

describe("src/data/inventory.json", () => {
  it("is a valid inventory file", () => {
    expect(() => parseInventoryFile(realInventory)).not.toThrow();
  });

  it("uses the faction - unit - quantity shape for every entry", () => {
    for (const entry of realInventory.entries) {
      expect(Object.keys(entry).slice(0, 3)).toEqual(["faction", "unit", "quantity"]);
    }
  });

  it("prices every Halo: Flashpoint miniature of the owned boxes", () => {
    const halo = parseInventoryFile(realInventory).filter(
      (e) => e.category === "wargaming" && e.system === "Halo: Flashpoint",
    );
    // Spartan Edition 20, Grizzly 4, Cerberus 4, Rise of the Banished 13, Feet First 18.
    expect(halo.reduce((sum, e) => sum + e.quantity, 0)).toBe(59);
    expect(halo.every((e) => e.category === "wargaming" && e.points != null)).toBe(true);
  });
});

describe("inventoryKey", () => {
  it("ignores case and extra whitespace", () => {
    expect(inventoryKey({ category: "wargaming", faction: " Faction  A", unit: "Rifle SQUAD " })).toBe(
      inventoryKey({ category: "wargaming", faction: "faction a", unit: "rifle squad" }),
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
    instance("a", "w1", "unbuilt"),
    instance("b", "w1", "unbuilt"),
    instance("c", "w2", "finished"),
    instance("d", "s1", "painting"),
  ];

  it("writes faction - unit - quantity objects with the shared system as default", () => {
    const file = buildInventoryFile(definitions, instances);
    expect(file).toEqual({
      $schema: "./inventory.schema.json",
      version: 1,
      defaults: { system: "Skirmish" },
      entries: [
        { category: "scale", unit: "Tank", quantity: 1, scaleRatio: "1:35", brand: "Some brand", painting: 1 },
        { faction: "Faction A", unit: "Hero", quantity: 1, points: 80, finished: 1 },
        { faction: "Faction A", unit: "Rifle Squad", quantity: 2 },
      ],
    });
    const wargaming = file.entries.filter((e) => !e.category);
    for (const entry of wargaming) {
      expect(Object.keys(entry).slice(0, 3)).toEqual(["faction", "unit", "quantity"]);
    }
  });

  it("round-trips through parseInventoryFile", () => {
    const entries = parseInventoryFile(buildInventoryFile(definitions, instances));
    const byUnit = Object.fromEntries(entries.map((entry) => [entry.unit, entry]));
    expect(byUnit["Rifle Squad"]).toMatchObject({ quantity: 2, system: "Skirmish", faction: "Faction A" });
    expect(byUnit.Hero).toMatchObject({ quantity: 1, progress: { finished: 1 }, points: 80, system: "Skirmish" });
    expect(byUnit.Tank).toMatchObject({ category: "scale", scaleRatio: "1:35", progress: { painting: 1 }, brand: "Some brand" });
  });

  it("keeps per-entry systems when they differ and flags a missing faction", () => {
    const mixed: ModelDefinition[] = [
      definitions[0],
      { ...definitions[1], wargaming: { system: "Other" } } as ModelDefinition,
    ];
    const file = buildInventoryFile(mixed, []);
    expect(file.defaults).toBeUndefined();
    expect(file.entries).toContainEqual({ faction: "", unit: "Hero", quantity: 0, system: "Other" });
    expect(() => parseInventoryFile(file)).toThrow(/faction/);
  });
});
