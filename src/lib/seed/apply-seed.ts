import { modelRepository, type ModelRepository } from "@/lib/db/repository";
import { seedLogStore, type SeedLogStore } from "@/lib/db/seed-log";
import {
  MODEL_STATES,
  WORKED_STATES,
  type ModelDefinition,
} from "@/lib/domain/types";
import {
  definitionInventoryKey,
  inventoryKey,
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
  /** Copies moved forward because the file's stage counts changed. */
  advancedInstances: number;
  /** Copies moved from a generic model to the specific one (`splitFrom`). */
  movedInstances: number;
  /** Existing models whose points were set from the file. */
  repricedDefinitions: number;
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
 * Moves copies forward until, for every stage, at least as many copies as the
 * file says have reached it. Never moves a copy back. Returns how many copies
 * changed state.
 */
async function advanceCopies(
  repository: ModelRepository,
  definitionId: string,
  item: ResolvedInventoryEntry,
): Promise<number> {
  const copies = (
    await repository.listInstances({ modelDefinitionId: definitionId })
  )
    .map(({ id, state }) => ({ id, stage: MODEL_STATES.indexOf(state) }))
    // Furthest along first, so those are the ones that move on.
    .sort((a, b) => b.stage - a.stage);

  let advanced = 0;
  let expected = 0;
  // From Finished down: the first `expected` copies must be at `state` or later.
  for (const state of [...WORKED_STATES].reverse()) {
    const stage = MODEL_STATES.indexOf(state);
    const from = expected;
    expected += item.progress[state];
    for (const copy of copies.slice(from, expected)) {
      if (copy.stage >= stage) continue;
      await repository.updateInstanceState(copy.id, state);
      advanced += 1;
    }
  }
  return advanced;
}

/**
 * Moves up to `needed` copies stored under the entry's earlier generic names
 * (`splitFrom`) to `definitionId`, and deletes a generic model once it is
 * empty. Returns how many copies moved.
 */
async function claimSplitCopies(
  { repository, seedLog }: SeedDeps,
  definitionByKey: Map<string, ModelDefinition>,
  definitionId: string,
  item: ResolvedInventoryEntry,
  needed: number,
): Promise<number> {
  if (item.category !== "wargaming") return 0;
  let moved = 0;
  for (const unit of item.splitFrom ?? []) {
    if (moved >= needed) break;
    const key = inventoryKey({ ...item, unit });
    // The log still finds the generic model if it was renamed in the app.
    const genericId =
      (await seedLog.get(key))?.definitionId ?? definitionByKey.get(key)?.id;
    if (!genericId || genericId === definitionId) continue;
    const copies = await repository.listInstances({
      modelDefinitionId: genericId,
    });
    const claimed = copies.slice(0, needed - moved);
    for (const copy of claimed) {
      await repository.moveInstance(copy.id, definitionId);
    }
    moved += claimed.length;
    if (claimed.length > 0 && claimed.length === copies.length) {
      await repository.deleteDefinition(genericId);
      definitionByKey.delete(key);
    }
  }
  return moved;
}

/**
 * Sets the file's points on an existing model, unless they were already
 * applied or the owner typed different ones in the app.
 */
async function applyPoints(
  repository: ModelRepository,
  definition: ModelDefinition,
  item: ResolvedInventoryEntry,
  appliedPoints: number | undefined,
): Promise<boolean> {
  if (item.category !== "wargaming" || definition.category !== "wargaming") {
    return false;
  }
  const { points } = item;
  const current = definition.wargaming.points;
  if (points == null || points === appliedPoints || points === current) {
    return false;
  }
  if (current != null && current !== appliedPoints) return false;
  await repository.updateDefinition(definition.id, {
    ...definition,
    wargaming: { ...definition.wargaming, points },
  });
  return true;
}

/**
 * Preloads inventory-file entries into the browser's IndexedDB. Idempotent and
 * non-destructive:
 *
 * - New item → create the model + `quantity` copies in the file's states.
 * - Same faction+name already exists (typed in the UI) → adopt it, top up
 *   copies to `quantity` and move them forward to the file's states.
 * - `quantity` raised in the file → add the extra copies.
 * - Stage counts (`building`, `finished`…) changed in the file → move copies forward to match.
 *   Between file changes, whatever you do in the app is left alone.
 * - `points` added or changed in the file → set on the model, unless the
 *   owner typed other points in the app.
 * - `splitFrom` → copies stored under the old generic name move to the new
 *   entry with their state, notes and photo.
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
    movedInstances: 0,
    repricedDefinitions: 0,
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
    const points = item.category === "wargaming" ? item.points : undefined;
    const progress = { appliedProgress: item.progress, appliedPoints: points };

    if (entry) {
      const extra = item.quantity - entry.appliedQuantity;
      const progressChanged = WORKED_STATES.some(
        (state) =>
          item.progress[state] !== (entry.appliedProgress?.[state] ?? 0),
      );
      const pointsChanged = points !== entry.appliedPoints;
      if (extra <= 0 && !progressChanged && !pointsChanged) continue;
      const stillExists = await repository.getDefinition(entry.definitionId);
      if (stillExists) {
        if (
          await applyPoints(repository, stillExists, item, entry.appliedPoints)
        ) {
          result.repricedDefinitions += 1;
        }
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
      const missing = Math.max(0, item.quantity - owned.length);
      const moved = await claimSplitCopies(
        deps,
        definitionByKey,
        existing.id,
        item,
        missing,
      );
      result.movedInstances += moved;
      result.createdInstances += await addCopies(
        repository,
        existing.id,
        missing - moved,
      );
      if (await applyPoints(repository, existing, item, undefined)) {
        result.repricedDefinitions += 1;
      }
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
    const moved = await claimSplitCopies(
      deps,
      definitionByKey,
      definition.id,
      item,
      item.quantity,
    );
    result.movedInstances += moved;
    result.createdInstances += await addCopies(
      repository,
      definition.id,
      item.quantity - moved,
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
