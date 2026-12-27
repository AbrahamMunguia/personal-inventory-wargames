import { describe, it, expect } from "vitest";
import { nextStates, STATE_CONFIG, STATE_ORDER } from "./states";
import { MODEL_STATES } from "@/lib/domain/types";

describe("states config", () => {
  it("orders every domain state exactly once", () => {
    expect([...STATE_ORDER].sort()).toEqual([...MODEL_STATES].sort());
  });

  it("has a config entry for each state", () => {
    for (const state of MODEL_STATES) {
      expect(STATE_CONFIG[state].id).toBe(state);
    }
  });

  it("allows moving to any other state", () => {
    expect(nextStates("unbuilt")).toEqual(["building", "painting", "finished"]);
    expect(nextStates("building")).toEqual(["unbuilt", "painting", "finished"]);
    expect(nextStates("finished")).toEqual(["unbuilt", "building", "painting"]);
  });
});
