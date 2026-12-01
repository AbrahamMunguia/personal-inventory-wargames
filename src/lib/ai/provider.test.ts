import { describe, it, expect, vi } from "vitest";
import { runAiAnalysis, type AiAnalysisProvider } from "./provider";
import { getAiAnalysisProvider } from "./get-provider";
import type { ModelDefinition, ModelInstance } from "@/lib/domain/types";

const target: ModelInstance = {
  id: "i",
  modelDefinitionId: "d",
  state: "finished",
  createdAt: "",
  updatedAt: "",
};
const targetDefinition: ModelDefinition = {
  id: "d",
  name: "Bust",
  category: "freestyle",
  createdAt: "",
  updatedAt: "",
};

describe("runAiAnalysis", () => {
  it("wraps the provider outcome with provider id and timestamp", async () => {
    const provider: AiAnalysisProvider = {
      id: "fake",
      generate: vi.fn().mockResolvedValue({ summary: "ok", comparedInstanceIds: ["a"] }),
    };

    const analysis = await runAiAnalysis(provider, {
      target,
      targetDefinition,
      priorFinishedInstances: [],
    });

    expect(analysis).toMatchObject({ summary: "ok", comparedInstanceIds: ["a"], provider: "fake" });
    expect(Number.isNaN(Date.parse(analysis.generatedAt))).toBe(false);
  });
});

describe("getAiAnalysisProvider", () => {
  it("defaults to the local mock provider (no network calls)", () => {
    expect(getAiAnalysisProvider().id).toBe("mock");
  });
});
