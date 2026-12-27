import type { DBSchema } from "idb";
import type { ModelDefinition, ModelInstance, WorkedState } from "@/lib/domain/types";

export interface AppDBSchema extends DBSchema {
  modelDefinitions: {
    key: string;
    value: ModelDefinition;
    indexes: { "by-category": string };
  };
  modelInstances: {
    key: string;
    value: ModelInstance;
    indexes: { "by-definition": string; "by-state": string };
  };
  images: {
    key: string;
    value: Blob;
  };
  /** Which inventory-file items were already preloaded (added in v2). */
  seedLog: {
    key: string;
    value: SeedLogEntry;
  };
}

export interface SeedLogEntry {
  /** InventoryItem.key - category|faction|name. */
  seedKey: string;
  definitionId: string;
  /** Highest `quantity` from the file that has been applied so far. */
  appliedQuantity: number;
  /** File's per-stage counts last applied; an absent stage means 0. */
  appliedProgress?: Partial<Record<WorkedState, number>>;
  /** File's points last applied, so a later edit in the app is kept. */
  appliedPoints?: number;
  appliedAt: string;
}

export const DB_NAME = "backlog-bench";
export const DB_VERSION = 3;
