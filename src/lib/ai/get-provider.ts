import { env } from "@/config/env";
import { mockAiAnalysisProvider } from "./mock-provider";
import type { AiAnalysisProvider } from "./provider";

const PROVIDERS: Record<string, AiAnalysisProvider> = {
  mock: mockAiAnalysisProvider,
};

/**
 * Reads NEXT_PUBLIC_AI_PROVIDER and returns the matching provider, falling
 * back to the local mock heuristic for unknown ids. Register real providers
 * in PROVIDERS above as they're built.
 */
export function getAiAnalysisProvider(): AiAnalysisProvider {
  return PROVIDERS[env.aiProvider] ?? mockAiAnalysisProvider;
}
