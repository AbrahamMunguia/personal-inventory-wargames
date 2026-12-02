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
  /** Copies moved forward because the file's `ongoing`/`finished` changed. */
  advancedInstances: number;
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

async function addCopies(
  repository: ModelRepository,
  definitionId: string,
  copies: number,
): Promise<number> {
  for (let i = 0; i < copies; i++) {
    await repository.createInstance({ modelDefinitionId: definitionId });
  }
  return copies;
}

/**
 * Moves copies forward until at least `item.finished` are Finished and
 * `item.finished + item.ongoing` have been started. Never moves a copy back.
 * Returns how many copies changed state.
 */
async function advanceCopies(
  repository: ModelRepository,
  definitionId: string,
  item: ResolvedInventoryEntry,
): Promise<number> {
  const copies = await repository.listInstances({
    modelDefinitionId: definitionId,
  });
  const inState = (state: ModelState) =>
    copies.filter((copy) => copy.state === state);
  const ongoing = inState("ongoing");
  const backlog = inState("backlog");
  const finished = inState("finished").length;

  // Finish the copies already on the table before untouched ones.
  const toFinish = [...ongoing, ...backlog].slice(
    0,
    Math.max(0, item.finished - finished),
  );
  const finishing = new Set(toFinish.map((copy) => copy.id));
  const started = finished + toFinish.length +
    ongoing.filter((copy) => !finishing.has(copy.id)).length;
  const toStart = backlog
    .filter((copy) => !finishing.has(copy.id))
    .slice(0, Math.max(0, item.finished + item.ongoing - started));

  for (const copy of toFinish) {
    await repository.updateInstanceState(copy.id, "finished");
  }
  for (const copy of toStart) {
    await repository.updateInstanceState(copy.id, "ongoing");
  }
  return toFinish.length + toStart.length;
}

/**
 * Preloads inventory-file entries into the browser's IndexedDB. Idempotent and
 * non-destructive:
 *
 * - New item → create the model + `quantity` copies in the file's states.
 * - Same faction+name already exists (typed in the UI) → adopt it, top up
 *   copies to `quantity` and move them forward to the file's states.
 * - `quantity` raised in the file → add the extra copies.
 * - `ongoing`/`finished` changed in the file → move copies forward to match.
 *   Between file changes, whatever you do in the app is left alone.
 * - `quantity` or progress lowered, or the model deleted in the app → nothing
 *   is removed, moved back or re-created.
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
    advancedInstances: 0,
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
    const progress = {
      appliedOngoing: item.ongoing,
      appliedFinished: item.finished,
    };

    if (entry) {
      const extra = item.quantity - entry.appliedQuantity;
      const progressChanged =
        item.ongoing !== (entry.appliedOngoing ?? 0) ||
        item.finished !== (entry.appliedFinished ?? 0);
      if (extra <= 0 && !progressChanged) continue;
      const stillExists = await repository.getDefinition(entry.definitionId);
      if (stillExists) {
        if (extra > 0) {
          result.createdInstances += await addCopies(
            repository,
            entry.definitionId,
            extra,
          );
        }
        if (progressChanged) {
          result.advancedInstances += await advanceCopies(
            repository,
            entry.definitionId,
            item,
          );
        }
      }
      await seedLog.put({
        ...entry,
        ...progress,
        appliedQuantity: Math.max(item.quantity, entry.appliedQuantity),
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
        Math.max(0, item.quantity - owned.length),
      );
      result.advancedInstances += await advanceCopies(
        repository,
        existing.id,
        item,
      );
      await seedLog.put({
        ...progress,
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
      item.quantity,
    );
    // Part of creating the copies, so not counted as an advance.
    await advanceCopies(repository, definition.id, item);
    await seedLog.put({
      ...progress,
      seedKey: item.key,
      definitionId: definition.id,
      appliedQuantity: item.quantity,
      appliedAt: now(),
    });
  }

  return result;
}
