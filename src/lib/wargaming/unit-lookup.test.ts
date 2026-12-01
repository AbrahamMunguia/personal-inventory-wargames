import { describe, it, expect, vi, afterEach } from "vitest";

// Small fake dataset so tests don't load the real ~14 MB package and stay
// independent from upstream data changes.
const fakeUnits = [
  {
    id: "u-1",
    name: "Rifle Squad",
    faction: { name: "Faction A" },
    raw: { model_count: { min: 5 }, points: [{ models: 5, cost: 90 }] },
  },
  {
    id: "u-2",
    name: "Rifle Captain",
    faction: undefined,
    raw: { model_count: { min: 1 }, points: [] },
  },
];

const findAll = vi.fn((query: string) =>
  fakeUnits.filter((unit) => unit.name.toLowerCase().includes(query.toLowerCase())),
);

vi.mock("@alpaca-software/40kdc-data", () => ({
  units: {
    findAll: (query: string) => findAll(query),
    getAny: (id: string) => fakeUnits.find((unit) => unit.id === id),
  },
  baseUnitPoints: () => 90,
  pointsTierMissing: () => false,
}));

async function loadModule() {
  vi.resetModules();
  return import("./unit-lookup");
}

afterEach(() => {
  vi.unstubAllEnvs();
  findAll.mockClear();
});

describe("unit lookup (flag off - default)", () => {
  it("reports the feature as disabled", async () => {
    const { isFortyKdcLookupEnabled } = await loadModule();
    expect(isFortyKdcLookupEnabled()).toBe(false);
  });

  it("returns no suggestions and never touches the dataset", async () => {
    const { searchWargamingUnits, getWargamingUnitById } = await loadModule();
    expect(await searchWargamingUnits("Rifle")).toEqual([]);
    expect(await getWargamingUnitById("u-1")).toBeUndefined();
    expect(findAll).not.toHaveBeenCalled();
  });
});

describe("unit lookup (flag on)", () => {
  it("ignores queries shorter than the minimum length", async () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_40KDC_LOOKUP", "true");
    const { searchWargamingUnits } = await loadModule();
    expect(await searchWargamingUnits(" R ")).toEqual([]);
    expect(findAll).not.toHaveBeenCalled();
  });

  it("maps dataset units to suggestions and respects the limit", async () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_40KDC_LOOKUP", "true");
    const { searchWargamingUnits } = await loadModule();

    const results = await searchWargamingUnits("rifle", 1);
    expect(findAll).toHaveBeenCalledWith("rifle");
    expect(results).toEqual([
      {
        id: "u-1",
        name: "Rifle Squad",
        factionName: "Faction A",
        suggestedPoints: 90,
        suggestedSquadSize: 5,
      },
    ]);
  });

  it("omits suggested points when the unit has no points data", async () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_40KDC_LOOKUP", "true");
    const { getWargamingUnitById } = await loadModule();
    expect(await getWargamingUnitById("u-2")).toEqual({
      id: "u-2",
      name: "Rifle Captain",
      factionName: undefined,
      suggestedPoints: undefined,
      suggestedSquadSize: 1,
    });
    expect(await getWargamingUnitById("missing")).toBeUndefined();
  });
});
