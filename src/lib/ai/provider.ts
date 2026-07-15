import type {
  AiAnalysis,
  ModelDefinition,
  ModelInstance,
} from "@/lib/domain/types";

export interface AiAnalysisContext {
  target: ModelInstance;
  targetDefinition: ModelDefinition;
  /** Other finished instances, most recently finished first. */
  priorFinishedInstances: ModelInstance[];
}

export interface AiAnalysisOutcome {
  summary: string;
  comparedInstanceIds: string[];
}

/**
 * Swappable seam for the Grading module's "AI Generated analytics" field.
 * The default (and only current) implementation is a local heuristic with no
 * network calls - see mock-provider.ts. Point NEXT_PUBLIC_AI_PROVIDER at a
 * new id and register it here to plug in a real LLM later.
 */
export interface AiAnalysisProvider {
  id: string;
  generate(context: AiAnalysisContext): Promise<AiAnalysisOutcome>;
}

export async function runAiAnalysis(
  provider: AiAnalysisProvider,
  context: AiAnalysisContext,
): Promise<AiAnalysis> {
  const outcome = await provider.generate(context);
  return {
    summary: outcome.summary,
    comparedInstanceIds: outcome.comparedInstanceIds,
    provider: provider.id,
    generatedAt: new Date().toISOString(),
  };
}
