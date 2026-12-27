import { describe, it, expect } from "vitest";
import {
  buildCollectionUnits,
  buildCollectionView,
  collectionForSystem,
  countUnitsByCollection,
  defaultDirectionFor,
  DEFAULT_FILTERS,
  factionKey,
  filterUnits,
  groupByFaction,
  isCopyCounted,
  NO_FACTION_KEY,
  normalizeSystem,
  sortUnits,
  type CollectionUnit,
} from "./collection-view";
import type { ModelDefinition, ModelInstance, ModelState } from "@/lib/domain/types";

const ts = "2026-01-01T00:00:00.000Z";
let seq = 0;

function wargaming(
  name: string,
  faction: string | undefined,
  extra: { system?: string; points?: number; brand?: string } = {},
): ModelDefinition {
  return {
    id: `def-${++seq}`,
    name,
    category: "wargaming",
    brand: extra.brand,
    wargaming: { faction, system: extra.system ?? "Warhammer 40,000", points: extra.points },
    createdAt: ts,
    updatedAt: ts,
  };
}

function copies(definition: ModelDefinition, ...states: ModelState[]): ModelInstance[] {
  return states.map((state, i) => ({
    id: `${definition.id}-c${i}`,
    modelDefinitionId: definition.id,
    state,
    createdAt: ts,
    updatedAt: ts,
  }));
}

const repulsor = wargaming("Repulsor Executioner", "Space Marines", { points: 220 });
const techmarine = wargaming("Techmarine", "Space Marines", { points: 55 });
const guilliman = wargaming("Roboute Guilliman", "Space Marines", { points: 340 });
const boyz = wargaming("Boyz", "Orks", { points: 85, brand: "Some Brand" });
const loner = wargaming("Unaligned Hero", undefined);
const gundam = wargaming("RX Unit", "Federation", { system: "Gundam Assemble" });
const halo = wargaming("Spartan Team", "UNSC", { system: "halo flashpoint" });
const other = wargaming("Knight", "Kingdom", { system: "Some Other Game" });
const tank: ModelDefinition = {
  id: "scale-1",
  name: "Tank",
  category: "scale",
  scale: { scaleRatio: "1:35" },
  createdAt: ts,
  updatedAt: ts,
};

const definitions = [repulsor, techmarine, guilliman, boyz, loner, gundam, halo, other, tank];
const instances = [
  ...copies(repulsor, "unbuilt", "unbuilt", "finished"),
  ...copies(techmarine, "painting", "unbuilt"),
  ...copies(guilliman, "finished"),
  ...copies(boyz, "unbuilt"),
];

describe("collectionForSystem", () => {
  it.each([
    ["Warhammer 40,000", "warhammer-40k"],
    ["warhammer 40k", "warhammer-40k"],
    ["WH40K", "warhammer-40k"],
    ["Gundam Assemble", "gundam-assemble"],
    ["Halo: Flashpoint", "halo-flashpoint"],
    ["halo flashpoint", "halo-flashpoint"],
  ])("maps %j to %s", (system, id) => {
    expect(collectionForSystem(system)).toBe(id);
  });

  it("ignores unknown or missing systems", () => {
    expect(collectionForSystem("Some Other Game")).toBeUndefined();
    expect(collectionForSystem(undefined)).toBeUndefined();
  });

  it("normalizes case, spacing, punctuation and accents", () => {
    expect(normalizeSystem(" Hälo:  Flash-point ")).toBe("haloflashpoint");
  });
});

describe("buildCollectionUnits", () => {
  it("keeps only wargaming models of the collection with copy stats", () => {
    const units = buildCollectionUnits(definitions, instances, "warhammer-40k");
    expect(units.map((u) => u.definition.name).sort()).toEqual(
      ["Boyz", "Repulsor Executioner", "Roboute Guilliman", "Techmarine", "Unaligned Hero"],
    );
    const rep = units.find((u) => u.definition.id === repulsor.id)!;
    expect(rep).toMatchObject({
      faction: "Space Marines",
      copies: 3,
      byState: { unbuilt: 2, building: 0, painting: 0, finished: 1 },
      points: 220,
      totalPoints: 660,
    });
    expect(rep.progress).toBeCloseTo(1 / 3);
    expect(rep.instances.map((i) => i.state)).toEqual(["unbuilt", "unbuilt", "finished"]);
    expect(units.find((u) => u.definition.id === loner.id)).toMatchObject({
      faction: undefined,
      copies: 0,
      progress: 0,
      totalPoints: 0,
    });
  });

  it("lists each unit's own copies, oldest first", () => {
    const def = wargaming("Ordered", "Space Marines");
    const at = (id: string, createdAt: string): ModelInstance => ({
      id,
      modelDefinitionId: def.id,
      state: "unbuilt",
      createdAt,
      updatedAt: createdAt,
    });
    const units = buildCollectionUnits(
      [def, repulsor],
      [at("late", "2026-03-01T00:00:00.000Z"), at("early", "2026-01-01T00:00:00.000Z"), ...instances],
      "warhammer-40k",
    );
    expect(units.find((u) => u.definition.id === def.id)!.instances.map((i) => i.id)).toEqual([
      "early",
      "late",
    ]);
    expect(units.find((u) => u.definition.id === repulsor.id)!.instances).toHaveLength(3);
  });

  it("counts models per collection", () => {
    expect(countUnitsByCollection(definitions)).toEqual({
      "warhammer-40k": 5,
      "gundam-assemble": 1,
      "halo-flashpoint": 1,
    });
  });
});

describe("filterUnits", () => {
  const units = buildCollectionUnits(definitions, instances, "warhammer-40k");
  const names = (list: CollectionUnit[]) => list.map((u) => u.definition.name).sort();

  it("matches every word against name, faction and brand, ignoring case", () => {
    expect(names(filterUnits(units, { query: "space TECH", state: "all" }))).toEqual(["Techmarine"]);
    expect(names(filterUnits(units, { query: "orks", state: "all" }))).toEqual(["Boyz"]);
    expect(names(filterUnits(units, { query: "some brand", state: "all" }))).toEqual(["Boyz"]);
    expect(filterUnits(units, { query: "   ", state: "all" })).toHaveLength(units.length);
  });

  it("keeps units with at least one copy in the chosen state", () => {
    expect(names(filterUnits(units, { query: "", state: "finished" }))).toEqual([
      "Repulsor Executioner",
      "Roboute Guilliman",
    ]);
    expect(names(filterUnits(units, { query: "", state: "painting" }))).toEqual(["Techmarine"]);
  });

  it("combines search and state", () => {
    expect(filterUnits(units, { query: "orks", state: "finished" })).toEqual([]);
  });
});

describe("sortUnits", () => {
  const units = buildCollectionUnits(definitions, instances, "warhammer-40k");
  const order = (field: Parameters<typeof sortUnits>[1]["field"], direction: "asc" | "desc") =>
    sortUnits(units, { field, direction }).map((u) => u.definition.name);

  it("sorts alphabetically by default and in reverse", () => {
    expect(order("name", "asc")).toEqual([
      "Boyz",
      "Repulsor Executioner",
      "Roboute Guilliman",
      "Techmarine",
      "Unaligned Hero",
    ]);
    expect(order("name", "desc")[0]).toBe("Unaligned Hero");
  });

  it("sorts by copies with name as tie-breaker", () => {
    expect(order("copies", "desc")).toEqual([
      "Repulsor Executioner",
      "Techmarine",
      "Boyz",
      "Roboute Guilliman",
      "Unaligned Hero",
    ]);
  });

  it("sorts by points and keeps units without points last in both directions", () => {
    expect(order("points", "desc")).toEqual([
      "Roboute Guilliman",
      "Repulsor Executioner",
      "Boyz",
      "Techmarine",
      "Unaligned Hero",
    ]);
    expect(order("points", "asc").at(-1)).toBe("Unaligned Hero");
  });

  it("sorts by total points and progress", () => {
    expect(order("totalPoints", "desc").slice(0, 2)).toEqual(["Repulsor Executioner", "Roboute Guilliman"]);
    expect(order("progress", "desc")[0]).toBe("Roboute Guilliman");
  });

  it("does not mutate its input", () => {
    const before = units.map((u) => u.definition.id);
    sortUnits(units, { field: "copies", direction: "desc" });
    expect(units.map((u) => u.definition.id)).toEqual(before);
  });

  it("defaults names to A→Z and numbers to biggest first", () => {
    expect(defaultDirectionFor("name")).toBe("asc");
    expect(defaultDirectionFor("points")).toBe("desc");
  });
});

describe("groupByFaction", () => {
  it("groups case-insensitively, factions A→Z, no-faction last, with totals", () => {
    const units = sortUnits(buildCollectionUnits(definitions, instances, "warhammer-40k"), {
      field: "name",
      direction: "asc",
    });
    const groups = groupByFaction(units);
    expect(groups.map((g) => g.faction)).toEqual(["Orks", "Space Marines", undefined]);
    expect(groups[1]).toMatchObject({
      key: "space-marines",
      totals: { units: 3, copies: 6, totalPoints: 660 + 110 + 340, unpricedUnits: 0 },
    });
    expect(groups[1].units.map((u) => u.definition.name)).toEqual([
      "Repulsor Executioner",
      "Roboute Guilliman",
      "Techmarine",
    ]);
    expect(groups[2].key).toBe(NO_FACTION_KEY);
  });

  it("builds tab-safe faction keys", () => {
    expect(factionKey("Adeptus Astartes: Space Wolves")).toBe("adeptus-astartes-space-wolves");
    expect(factionKey("  ")).toBe(NO_FACTION_KEY);
  });
});

describe("buildCollectionView", () => {
  it("returns the collection total and filtered, sorted groups", () => {
    const view = buildCollectionView(definitions, instances, "warhammer-40k", {
      ...DEFAULT_FILTERS,
      query: "techm",
    });
    expect(view.total).toBe(5);
    expect(view.groups).toHaveLength(1);
    expect(view.groups[0].units.map((u) => u.definition.name)).toEqual(["Techmarine"]);
  });
});

describe("points from the dataset and the count-finished toggle", () => {
  const datasetPoints = (definition: { name: string }) =>
    definition.name === "Repulsor Executioner"
      ? { unitId: "repulsor-executioner", unitName: "Repulsor Executioner", points: 260, modelCount: 1 }
      : definition.name === "Techmarine"
        ? { unitId: "techmarine", unitName: "Techmarine", points: 55, modelCount: 1 }
        : undefined;

  it("prefers dataset points, falls back to the model's own and flags misses", () => {
    const units = buildCollectionUnits(definitions, instances, "warhammer-40k", { datasetPoints });
    const byName = (name: string) => units.find((u) => u.definition.name === name)!;
    expect(byName("Repulsor Executioner")).toMatchObject({
      points: 260,
      pointsSource: "dataset",
      datasheet: { unitId: "repulsor-executioner", unitName: "Repulsor Executioner", modelCount: 1 },
      datasetMissing: false,
      countedCopies: 3,
      totalPoints: 780,
    });
    expect(byName("Roboute Guilliman")).toMatchObject({
      points: 340,
      pointsSource: "manual",
      datasetMissing: true,
    });
    expect(byName("Unaligned Hero")).toMatchObject({
      points: undefined,
      pointsSource: undefined,
      datasetMissing: true,
    });
  });

  it("does not flag misses when the collection is not priced from the dataset", () => {
    const units = buildCollectionUnits(definitions, instances, "warhammer-40k");
    expect(units.every((u) => !u.datasetMissing)).toBe(true);
    expect(units.find((u) => u.definition.name === "Boyz")?.pointsSource).toBe("manual");
  });

  it("leaves finished copies out of totals when the toggle is off", () => {
    const units = buildCollectionUnits(definitions, instances, "warhammer-40k", {
      datasetPoints,
      countFinished: false,
    });
    const rep = units.find((u) => u.definition.name === "Repulsor Executioner")!;
    expect(rep).toMatchObject({ copies: 3, countedCopies: 2, totalPoints: 520, finishedCounted: false });
    const guilliman = units.find((u) => u.definition.name === "Roboute Guilliman")!;
    expect(guilliman).toMatchObject({ countedCopies: 0, totalPoints: 0 });
  });

  it("tells which copies count", () => {
    expect(isCopyCounted({ state: "finished" }, true)).toBe(true);
    expect(isCopyCounted({ state: "finished" }, false)).toBe(false);
    expect(isCopyCounted({ state: "painting" }, false)).toBe(true);
  });

  it("sums the group's cards and counts units without points", () => {
    const noPoints = wargaming("Mystery Unit", "Space Marines");
    const groups = groupByFaction(
      buildCollectionUnits(
        [...definitions, noPoints],
        [...instances, ...copies(noPoints, "unbuilt")],
        "warhammer-40k",
        { datasetPoints, countFinished: false },
      ),
    );
    const marines = groups.find((g) => g.key === "space-marines")!;
    // Repulsor 2 × 260 + Techmarine 2 × 55 + Guilliman (finished, left out).
    expect(marines.totals).toEqual({
      units: 4,
      copies: 7,
      totalPoints: 520 + 110,
      unpricedUnits: 1,
    });
  });

  it("sorts by the counted total and searches the datasheet name", () => {
    const renamed = () => ({ unitId: "x", unitName: "Gravis Tank", points: 10, modelCount: 1 });
    const view = buildCollectionView(
      definitions,
      instances,
      "warhammer-40k",
      { ...DEFAULT_FILTERS, query: "gravis" },
      { datasetPoints: renamed },
    );
    expect(view.groups.flatMap((g) => g.units)).toHaveLength(5);

    const sorted = buildCollectionView(
      definitions,
      instances,
      "warhammer-40k",
      { ...DEFAULT_FILTERS, sort: { field: "totalPoints", direction: "desc" } },
      { datasetPoints, countFinished: false },
    );
    const marines = sorted.groups.find((g) => g.key === "space-marines")!;
    expect(marines.units.map((u) => u.definition.name)).toEqual([
      "Repulsor Executioner",
      "Techmarine",
      "Roboute Guilliman",
    ]);
  });
});
