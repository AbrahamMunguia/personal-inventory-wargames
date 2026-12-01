import { describe, it, expect } from "vitest";
import {
  createInstanceInputSchema,
  instanceDescriptionSchema,
  modelDefinitionInputSchema,
} from "./schemas";

describe("modelDefinitionInputSchema", () => {
  it("accepts a scale definition and trims strings", () => {
    const parsed = modelDefinitionInputSchema.parse({
      name: "  Tank  ",
      category: "scale",
      scale: { scaleRatio: " 1:35 " },
    });
    expect(parsed).toEqual({ name: "Tank", category: "scale", scale: { scaleRatio: "1:35" } });
  });

  it("requires a scale ratio for scale models", () => {
    const result = modelDefinitionInputSchema.safeParse({
      name: "Tank",
      category: "scale",
      scale: { scaleRatio: "  " },
    });
    expect(result.success).toBe(false);
  });

  it("coerces wargaming numbers and rejects invalid ones", () => {
    const parsed = modelDefinitionInputSchema.parse({
      name: "Rifle Squad",
      category: "wargaming",
      wargaming: { points: "90", squadSize: "5" },
    });
    expect(parsed).toMatchObject({ wargaming: { points: 90, squadSize: 5 } });

    expect(
      modelDefinitionInputSchema.safeParse({
        name: "Rifle Squad",
        category: "wargaming",
        wargaming: { squadSize: 0 },
      }).success,
    ).toBe(false);
    expect(
      modelDefinitionInputSchema.safeParse({
        name: "Rifle Squad",
        category: "wargaming",
        wargaming: { points: -1 },
      }).success,
    ).toBe(false);
  });

  it("lets freestyle specs be omitted", () => {
    expect(
      modelDefinitionInputSchema.safeParse({ name: "Bust", category: "freestyle" }).success,
    ).toBe(true);
  });

  it("rejects unknown categories", () => {
    expect(
      modelDefinitionInputSchema.safeParse({ name: "X", category: "diorama" }).success,
    ).toBe(false);
  });
});

describe("createInstanceInputSchema", () => {
  it("defaults new instances to backlog", () => {
    expect(createInstanceInputSchema.parse({ modelDefinitionId: "d" }).initialState).toBe(
      "backlog",
    );
  });

  it("never allows creating an instance as finished", () => {
    expect(
      createInstanceInputSchema.safeParse({ modelDefinitionId: "d", initialState: "finished" })
        .success,
    ).toBe(false);
  });
});

describe("instanceDescriptionSchema", () => {
  it("caps descriptions at 4000 characters", () => {
    expect(instanceDescriptionSchema.safeParse("a".repeat(4000)).success).toBe(true);
    expect(instanceDescriptionSchema.safeParse("a".repeat(4001)).success).toBe(false);
  });
});
