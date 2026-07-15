import { describe, it, expect } from "vitest";
import { mockAiAnalysisProvider } from "./mock-provider";
import type { ModelDefinition, ModelInstance } from "@/lib/domain/types";

function makeDefinition(overrides: Partial<ModelDefinition> = {}): ModelDefinition {
  return {
    id: "def-1",
    name: "ElGrande Tank",
    category: "freestyle",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  } as ModelDefinition;
}

function makeInstance(overrides: Partial<ModelInstance> = {}): ModelInstance {
  return {
    id: "inst-1",
    modelDefinitionId: "def-1",
    state: "finished",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("mockAiAnalysisProvider", () => {
  it("calls out the first finished build when there is no prior history", async () => {
    const target = makeInstance({ description: "Tried a new wash technique." });
    const result = await mockAiAnalysisProvider.generate({
      target,
      targetDefinition: makeDefinition(),
      priorFinishedInstances: [],
    });

    expect(result.summary).toContain("first finished build");
    expect(result.comparedInstanceIds).toHaveLength(0);
  });

  it("compares word count against prior same-definition builds", async () => {
    const definition = makeDefinition();
    const prior = makeInstance({
      id: "inst-0",
      description: "Base coat only.",
      finishedAt: "2026-01-01T00:00:00.000Z",
    });
    const target = makeInstance({
      id: "inst-2",
      description:
        "Spent a lot of extra time this round blending the shadows and adding fine weathering details along the hull.",
    });

    const result = await mockAiAnalysisProvider.generate({
      target,
      targetDefinition: definition,
      priorFinishedInstances: [prior],
    });

    expect(result.comparedInstanceIds).toEqual([prior.id]);
    expect(result.summary).toContain("noticeably more than usual");
  });

  it("prompts for notes when the description is empty", async () => {
    const result = await mockAiAnalysisProvider.generate({
      target: makeInstance({ description: "" }),
      targetDefinition: makeDefinition(),
      priorFinishedInstances: [makeInstance({ id: "inst-0", description: "Nice job." })],
    });

    expect(result.summary).toContain("No notes were written");
  });
});
