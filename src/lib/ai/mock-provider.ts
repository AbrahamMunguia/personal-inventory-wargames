import type { ModelInstance } from "@/lib/domain/types";
import type {
  AiAnalysisContext,
  AiAnalysisOutcome,
  AiAnalysisProvider,
} from "./provider";

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "but", "of", "to", "in", "on", "for",
  "with", "is", "was", "were", "are", "it", "this", "that", "i", "my",
  "me", "so", "very", "really", "just", "at", "as", "be", "been", "still",
  "some", "more", "than", "then", "also", "had", "have", "has", "not",
]);

function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9']+/g) ?? [];
}

function averageWordCount(instances: ModelInstance[]): number {
  const counted = instances.filter((instance) => instance.description);
  if (counted.length === 0) return 0;
  const total = counted.reduce(
    (sum, instance) => sum + wordsOf(instance.description ?? "").length,
    0,
  );
  return total / counted.length;
}

function recurringKeywords(
  currentDescription: string,
  priorDescriptions: string[],
  limit = 3,
): string[] {
  const currentWords = new Set(
    wordsOf(currentDescription).filter(
      (word) => word.length >= 4 && !STOPWORDS.has(word),
    ),
  );
  if (currentWords.size === 0 || priorDescriptions.length === 0) return [];

  const counts = new Map<string, number>();
  for (const description of priorDescriptions) {
    const priorWords = new Set(wordsOf(description));
    for (const word of currentWords) {
      if (priorWords.has(word)) {
        counts.set(word, (counts.get(word) ?? 0) + 1);
      }
    }
  }

  return [...counts.entries()]
    .filter(([, count]) => count >= Math.max(1, Math.ceil(priorDescriptions.length * 0.4)))
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

function ordinal(n: number): string {
  const remainder100 = n % 100;
  if (remainder100 >= 11 && remainder100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

async function generate(
  context: AiAnalysisContext,
): Promise<AiAnalysisOutcome> {
  const { target, targetDefinition, priorFinishedInstances } = context;
  const description = target.description?.trim() ?? "";

  const sameDefinitionPrior = priorFinishedInstances.filter(
    (instance) => instance.modelDefinitionId === targetDefinition.id,
  );
  const comparisonPool =
    sameDefinitionPrior.length > 0 ? sameDefinitionPrior : priorFinishedInstances;
  const comparedInstanceIds = comparisonPool.slice(0, 5).map((i) => i.id);

  const lines: string[] = [];

  lines.push(
    `This is finished build #${sameDefinitionPrior.length + 1} of "${targetDefinition.name}" ` +
      `and your ${ordinal(priorFinishedInstances.length + 1)} finished piece overall.`,
  );

  if (!description) {
    lines.push(
      "No notes were written for this build yet - jot down what you liked next time for a richer comparison.",
    );
  } else if (comparisonPool.length > 0) {
    const avgPrior = averageWordCount(comparisonPool);
    const currentWords = wordsOf(description).length;

    if (avgPrior > 0) {
      if (currentWords > avgPrior * 1.2) {
        lines.push(
          `You wrote noticeably more than usual (${currentWords} words vs an average of ${Math.round(avgPrior)}) - a good sign of deeper reflection on this one.`,
        );
      } else if (currentWords < avgPrior * 0.8) {
        lines.push(
          `This note is shorter than your average (${currentWords} words vs ${Math.round(avgPrior)}) - worth expanding next time to track progress more precisely.`,
        );
      } else {
        lines.push(
          `Your notes are about as detailed as usual (${currentWords} words, close to your ${Math.round(avgPrior)}-word average).`,
        );
      }
    }

    const keywords = recurringKeywords(
      description,
      comparisonPool.map((i) => i.description ?? ""),
    );
    if (keywords.length > 0) {
      lines.push(`Recurring focus across your builds: ${keywords.join(", ")}.`);
    }
  } else {
    lines.push(
      "This is your first finished build to grade - future entries will be compared against this one.",
    );
  }

  return {
    summary: lines.join(" "),
    comparedInstanceIds,
  };
}

export const mockAiAnalysisProvider: AiAnalysisProvider = {
  id: "mock",
  generate,
};
