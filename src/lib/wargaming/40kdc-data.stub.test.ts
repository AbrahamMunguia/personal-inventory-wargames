import { describe, it, expect } from "vitest";
import * as stub from "./40kdc-data.stub";

describe("40kdc-data build stub", () => {
  it("exposes the API surface unit-lookup.ts relies on, with empty data", () => {
    expect(stub.units.findAll()).toEqual([]);
    expect(stub.units.getAny()).toBeUndefined();
    expect(stub.baseUnitPoints()).toBeUndefined();
    expect(stub.pointsTierMissing()).toBe(true);
  });
});
