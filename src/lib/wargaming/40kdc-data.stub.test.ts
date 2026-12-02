import { describe, it, expect } from "vitest";
import * as stub from "./40kdc-data.stub";

describe("40kdc-data build stub", () => {
  it("exposes the API surface unit-lookup.ts and unit-points.ts rely on, with empty data", () => {
    expect(stub.units.all).toEqual([]);
    expect(stub.factions.all).toEqual([]);
    expect(stub.dataset.gameVersions).toEqual([]);
    expect(stub.normalizeName("Rifle Squad")).toBe("rifle squad");
    expect(stub.units.findAll()).toEqual([]);
    expect(stub.units.getAny()).toBeUndefined();
    expect(stub.baseUnitPoints()).toBeUndefined();
    expect(stub.pointsTierMissing()).toBe(true);
  });
});
