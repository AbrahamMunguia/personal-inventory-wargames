import { modelRepository, type ModelRepository } from "@/lib/db/repository";
import { seedLogStore, type SeedLogStore } from "@/lib/db/seed-log";
import type { ModelState } from "@/lib/domain/types";
import {
  definitionInventoryKey,
  toDefinitionInput,
  type ResolvedInventoryEntry,
} from "./inventory-file";

export interface SeedResult {
  /** Definitions created from the file. */
  createdDefinitions: number;
  /** Existing definitions (e.g. typed in the UI) matched by faction + name. */
  adoptedDefinitions: number;
  /** Tracked copies added (new entries + quantity increases). */
  createdInstances: number;
}

export interface SeedDeps {
  repository: ModelRepository;
  seedLog: SeedLogStore;
  now?: () => string;
}

const defaultDeps: SeedDeps = {
  repository: modelRepository,
  seedLog: seedLogStore,
};

/**
 * Copies to create for an item: finished first, then ongoing, rest backlog,
 * so `finished`/`ongoing` counts in the file are honoured on first import.
 */
function statesFor(item: ResolvedInventoryEntry, copies: number, isFirstImport: boolean) {
  const states: ModelState[] = [];
  const finished = isFirstImport ? Math.min(item.finished, copies) : 0;
  const ongoing = isFirstImport
    ? Math.min(item.ongoing, copies - finished)
    : 0;
  for (let i = 0; i < finished; i++) states.push("finished");
  for (let i = 0; i < ongoing; i++) states.push("ongoing");
  while (states.length < copies) states.push("backlog");
  return states;
}

async function addCopies(
  repository: ModelRepository,
  definitionId: string,
  states: ModelState[],
): Promise<number> {
  for (const state of states) {
    const instance = await repository.createInstance({
      modelDefinitionId: definitionId,
      initialState: state === "ongoing" ? "ongoing" : "backlog",
    });
    if (state === "finished") {
      await repository.updateInstanceState(instance.id, "finished");
    }
  }
  return states.length;
}

/**
 * Preloads inventory-file entries into the browser's IndexedDB. Idempotent and
 * non-destructive:
 *
 * - New item → create the model + `quantity` copies.
 * - Same faction+name already exists (typed in the UI) → adopt it and only
 *   top up copies to `quantity`.
 * - `quantity` raised in the file → add the extra copies as backlog.
 * - `quantity` lowered, or the model deleted in the app → nothing is removed
 *   or re-created; your progress in the app always wins.
 */
export async function applyInventorySeed(
  entries: ResolvedInventoryEntry[],
  deps: SeedDeps = defaultDeps,
): Promise<SeedResult> {
  const { repository, seedLog } = deps;
  const now = deps.now ?? (() => new Date().toISOString());
  const result: SeedResult = {
    createdDefinitions: 0,
    adoptedDefinitions: 0,
    createdInstances: 0,
  };

  const definitions = await repository.listDefinitions();
  const definitionByKey = new Map(
    definitions.map((definition) => [
      definitionInventoryKey(definition),
      definition,
    ]),
  );

  for (const item of entries) {
    const entry = await seedLog.get(item.key);

    if (entry) {
      if (item.quantity <= entry.appliedQuantity) continue;
      const stillExists = await repository.getDefinition(entry.definitionId);
      if (stillExists) {
        result.createdInstances += await addCopies(
          repository,
          entry.definitionId,
          statesFor(item, item.quantity - entry.appliedQuantity, false),
        );
      }
      await seedLog.put({
        ...entry,
        appliedQuantity: item.quantity,
        appliedAt: now(),
      });
      continue;
    }

    const existing = definitionByKey.get(item.key);
    if (existing) {
      const owned = await repository.listInstances({
        modelDefinitionId: existing.id,
      });
      result.adoptedDefinitions += 1;
      result.createdInstances += await addCopies(
        repository,
        existing.id,
        statesFor(item, Math.max(0, item.quantity - owned.length), false),
      );
      await seedLog.put({
        seedKey: item.key,
        definitionId: existing.id,
        appliedQuantity: Math.max(item.quantity, owned.length),
        appliedAt: now(),
      });
      continue;
    }

    const definition = await repository.createDefinition(toDefinitionInput(item));
    definitionByKey.set(item.key, definition);
    result.createdDefinitions += 1;
    result.createdInstances += await addCopies(
      repository,
      definition.id,
      statesFor(item, item.quantity, true),
    );
    await seedLog.put({
      seedKey: item.key,
      definitionId: definition.id,
      appliedQuantity: item.quantity,
      appliedAt: now(),
    });
  }

  return result;
}
