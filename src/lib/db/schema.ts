import type { DBSchema } from "idb";
import type { ModelDefinition, ModelInstance } from "@/lib/domain/types";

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
}

export const DB_NAME = "backlog-bench";
export const DB_VERSION = 1;
