import { describe, it, expect, vi, afterEach } from "vitest";
import type { GameVersion, Unit } from "@alpaca-software/40kdc-data";
import { createUnitPointsResolver, type PointsDataset } from "./unit-points";

// Small fake dataset so the tests stay independent from upstream data. The
// pricing helpers mimic the package's: highest tier the count reaches, and
// "missing" when no tier covers the count.
type Tier = { models: number; models_max?: number; cost: number };

function unit(
  id: string,
  name: string,
  faction: string,
  points: Tier[],
  extra: { min?: number; legend?: boolean } = {},
) {
  const raw = {
    id,
    name,
    faction_id: faction,
    points,
    model_count: { min: extra.min ?? points[0]?.models ?? 1 },
    is_legend: extra.legend,
  } as unknown as Unit;
  return { id, name, raw };
}

function covers(tiers: Tier[], count: number) {
  return tiers.some((tier) => count >= tier.models && count <= (tier.models_max ?? tier.models));
}

function fakeDataset(): PointsDataset {
  const units = [
    unit("intercessor-squad", "Intercessor Squad", "adeptus-astartes", [
      { models: 5, cost: 85 },
      { models: 10, cost: 170 },
    ]),
    unit("rhino", "Rhino", "grey-knights", [{ models: 1, cost: 75 }]),
    unit("rhino", "Rhino", "adeptus-astartes", [{ models: 1, cost: 70 }]),
    unit("legionaries", "Legionaries", "chaos-space-marines", [
      { models: 5, cost: 95 },
      { models: 6, models_max: 10, cost: 180 },
    ]),
    unit("old-hero", "Old Hero", "adeptus-astartes", [{ models: 1, cost: 60 }], { legend: true }),
    unit("old-hero-new", "Old Hero", "adeptus-astartes", [{ models: 1, cost: 80 }]),
    unit("trajann-valoris", "Trajann Valoris", "adeptus-custodes", [{ models: 1, cost: 265 }]),
    unit("unpriced", "Unpriced", "adeptus-astartes", []),
  ];
  const versions = [
    { edition: "11th", dataslate: "launch", effective_date: "2026-06-20" },
    { edition: "11th", dataslate: "2026-10-14", effective_date: "2026-10-14" },
    { edition: "10th", dataslate: "old", effective_date: "2025-01-01" },
  ] as unknown as GameVersion[];

  return {
    units: { all: units },
    factions: {
      all: [
        { id: "adeptus-astartes", name: "Adeptus Astartes" },
        { id: "grey-knights", name: "Grey Knights" },
        { id: "chaos-space-marines", name: "Chaos Space Marines" },
        { id: "adeptus-custodes", name: "Adeptus Custodes" },
      ],
    },
    dataset: { gameVersions: versions },
    normalizeName: (input) => input.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim(),
    baseUnitPoints: (raw, count) => {
      const tiers = (raw.points ?? []) as Tier[];
      return [...tiers].reverse().find((tier) => count >= tier.models)?.cost ?? tiers[0]?.cost ?? 0;
    },
    pointsTierMissing: (raw, count) => !covers((raw.points ?? []) as Tier[], count),
  };
}

describe("createUnitPointsResolver", () => {
  const resolver = createUnitPointsResolver(fakeDataset());

  it("reports the newest edition in the dataset", () => {
    expect(resolver.edition).toEqual({ edition: "11th", effectiveDate: "2026-10-14" });
  });

  it("matches plural and \"Squad\" names, priced for the squad size", () => {
    expect(resolver.resolve({ name: "Intercessors", faction: "Space Marines", squadSize: 10 })).toEqual({
      unitId: "intercessor-squad",
      unitName: "Intercessor Squad",
      points: 170,
      modelCount: 10,
    });
  });

  it("uses the minimum unit when there is no squad size or the dataset has no tier for it", () => {
    expect(resolver.resolve({ name: "Intercessor Squad" })?.points).toBe(85);
    expect(resolver.resolve({ name: "Intercessors", squadSize: 7 })).toMatchObject({
      points: 85,
      modelCount: 5,
    });
  });

  it("prices a squad size inside a ranged tier", () => {
    expect(resolver.resolve({ name: "Legionaries", faction: "Chaos Space Marines", squadSize: 10 })).toMatchObject({
      points: 180,
      modelCount: 10,
    });
  });

  it("prefers the model's faction (with faction aliases), else takes another faction", () => {
    expect(resolver.resolve({ name: "Rhino", faction: "Space Marines" })?.points).toBe(70);
    expect(resolver.resolve({ name: "Rhino", faction: "Grey Knights" })?.points).toBe(75);
    // Unknown faction: still priced from the first datasheet with that name.
    expect(resolver.resolve({ name: "Rhino", faction: "Somebody Else" })?.points).toBe(75);
  });

  it("prefers current datasheets over Legends", () => {
    expect(resolver.resolve({ name: "Old Hero", faction: "Space Marines" })?.unitId).toBe("old-hero-new");
  });

  it("uses hand-written aliases and the id picked in the model form", () => {
    expect(resolver.resolve({ name: "Trajan Valoris", faction: "Adeptus Custodes" })?.unitId).toBe(
      "trajann-valoris",
    );
    expect(resolver.resolve({ name: "My kitbash", externalUnitId: "legionaries" })?.unitId).toBe("legionaries");
  });

  it("returns undefined for unknown or unpriced units", () => {
    expect(resolver.resolve({ name: "Nothing Like This" })).toBeUndefined();
    expect(resolver.resolve({ name: "Unpriced" })).toBeUndefined();
  });
});

describe("loadUnitPointsResolver", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("resolves to null when the 40kdc integration is disabled", async () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_40KDC_LOOKUP", "false");
    vi.resetModules();
    const { loadUnitPointsResolver } = await import("./unit-points");
    await expect(loadUnitPointsResolver()).resolves.toBeNull();
  });
});
