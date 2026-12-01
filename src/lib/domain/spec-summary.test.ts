import { describe, it, expect } from "vitest";
import { specSummary } from "./spec-summary";
import type { ModelDefinition } from "./types";

const t = (key: string) => ({ scaleRatioLabel: "Scale ratio", pointsLabel: "Points" })[key] ?? key;
const base = { id: "d", name: "X", createdAt: "", updatedAt: "" };

describe("specSummary", () => {
  it("describes scale models by ratio", () => {
    const def: ModelDefinition = { ...base, category: "scale", scale: { scaleRatio: "1:72" } };
    expect(specSummary(def, t)).toBe("Scale ratio: 1:72");
  });

  it("joins the wargaming parts that are present", () => {
    const def: ModelDefinition = {
      ...base,
      category: "wargaming",
      wargaming: { points: 120, squadSize: 5, system: "Skirmish" },
    };
    expect(specSummary(def, t)).toBe("120 Points · x5 · Skirmish");
  });

  it("starts with the faction when present", () => {
    const def: ModelDefinition = {
      ...base,
      category: "wargaming",
      wargaming: { faction: "Faction A", squadSize: 3 },
    };
    expect(specSummary(def, t)).toBe("Faction A · x3");
  });

  it("keeps a points value of zero", () => {
    const def: ModelDefinition = { ...base, category: "wargaming", wargaming: { points: 0 } };
    expect(specSummary(def, t)).toBe("0 Points");
  });

  it("returns the freestyle technique or an empty string", () => {
    expect(
      specSummary({ ...base, category: "freestyle", freestyle: { technique: "Sculpted" } }, t),
    ).toBe("Sculpted");
    expect(specSummary({ ...base, category: "freestyle" }, t)).toBe("");
  });
});
