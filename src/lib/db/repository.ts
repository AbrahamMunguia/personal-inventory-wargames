import { getDb } from "./client";
import { validateImageFile } from "@/lib/images/validate-image";
import {
  createInstanceInputSchema,
  instanceDescriptionSchema,
  modelDefinitionInputSchema,
  type ModelDefinitionInput,
} from "@/lib/domain/schemas";
import type {
  AiAnalysis,
  Category,
  ModelDefinition,
  ModelInstance,
  ModelState,
} from "@/lib/domain/types";

export interface CreateInstanceInput {
  modelDefinitionId: string;
  initialState?: Exclude<ModelState, "finished">;
}

export interface InstanceFilter {
  modelDefinitionId?: string;
  state?: ModelState;
}

export interface DefinitionFilter {
  category?: Category;
}

export interface ModelRepository {
  listDefinitions(filter?: DefinitionFilter): Promise<ModelDefinition[]>;
  getDefinition(id: string): Promise<ModelDefinition | undefined>;
  createDefinition(input: ModelDefinitionInput): Promise<ModelDefinition>;
  updateDefinition(
    id: string,
    input: ModelDefinitionInput,
  ): Promise<ModelDefinition>;
  deleteDefinition(id: string): Promise<void>;

  listInstances(filter?: InstanceFilter): Promise<ModelInstance[]>;
  getInstance(id: string): Promise<ModelInstance | undefined>;
  createInstance(input: CreateInstanceInput): Promise<ModelInstance>;
  updateInstanceState(id: string, state: ModelState): Promise<ModelInstance>;
  /** Reassigns a copy to another model, keeping its state, notes and photo. */
  moveInstance(id: string, modelDefinitionId: string): Promise<ModelInstance>;
  updateInstanceDescription(
    id: string,
    description: string,
  ): Promise<ModelInstance>;
  uploadEvidenceImage(id: string, file: File): Promise<ModelInstance>;
  getEvidenceImageBlob(blobKey: string): Promise<Blob | undefined>;
  saveAiAnalysis(id: string, analysis: AiAnalysis): Promise<ModelInstance>;
}

function newId(): string {
  return crypto.randomUUID();
}

function now(): string {
  return new Date().toISOString();
}

/** Work has begun but the piece is not finished. */
function isInProgress(state: ModelState): boolean {
  return state !== "unbuilt" && state !== "finished";
}

async function requireInstance(
  db: Awaited<ReturnType<typeof getDb>>,
  id: string,
): Promise<ModelInstance> {
  const instance = await db.get("modelInstances", id);
  if (!instance) {
    throw new Error(`Model instance "${id}" was not found.`);
  }
  return instance;
}

class IndexedDbModelRepository implements ModelRepository {
  async listDefinitions(
    filter?: DefinitionFilter,
  ): Promise<ModelDefinition[]> {
    const db = await getDb();
    const all = await db.getAll("modelDefinitions");
    if (!filter?.category) return all;
    return all.filter((definition) => definition.category === filter.category);
  }

  async getDefinition(id: string): Promise<ModelDefinition | undefined> {
    const db = await getDb();
    return db.get("modelDefinitions", id);
  }

  async createDefinition(
    input: ModelDefinitionInput,
  ): Promise<ModelDefinition> {
    const parsed = modelDefinitionInputSchema.parse(input);
    const db = await getDb();
    const timestamp = now();
    const definition = {
      ...parsed,
      id: newId(),
      createdAt: timestamp,
      updatedAt: timestamp,
    } as ModelDefinition;
    await db.put("modelDefinitions", definition);
    return definition;
  }

  async updateDefinition(
    id: string,
    input: ModelDefinitionInput,
  ): Promise<ModelDefinition> {
    const parsed = modelDefinitionInputSchema.parse(input);
    const db = await getDb();
    const existing = await db.get("modelDefinitions", id);
    if (!existing) {
      throw new Error(`Model definition "${id}" was not found.`);
    }
    const updated = {
      ...parsed,
      id,
      createdAt: existing.createdAt,
      updatedAt: now(),
    } as ModelDefinition;
    await db.put("modelDefinitions", updated);
    return updated;
  }

  async deleteDefinition(id: string): Promise<void> {
    const db = await getDb();
    const linkedInstances = await this.listInstances({
      modelDefinitionId: id,
    });
    if (linkedInstances.length > 0) {
      throw new Error(
        "Cannot delete a model that still has tracked instances. Remove its instances first.",
      );
    }
    await db.delete("modelDefinitions", id);
  }

  async listInstances(filter?: InstanceFilter): Promise<ModelInstance[]> {
    const db = await getDb();
    const all = await db.getAll("modelInstances");
    return all.filter((instance) => {
      if (
        filter?.modelDefinitionId &&
        instance.modelDefinitionId !== filter.modelDefinitionId
      ) {
        return false;
      }
      if (filter?.state && instance.state !== filter.state) {
        return false;
      }
      return true;
    });
  }

  async getInstance(id: string): Promise<ModelInstance | undefined> {
    const db = await getDb();
    return db.get("modelInstances", id);
  }

  async createInstance(input: CreateInstanceInput): Promise<ModelInstance> {
    const parsed = createInstanceInputSchema.parse(input);
    const db = await getDb();
    const definition = await db.get(
      "modelDefinitions",
      parsed.modelDefinitionId,
    );
    if (!definition) {
      throw new Error(
        `Model definition "${parsed.modelDefinitionId}" was not found.`,
      );
    }
    const timestamp = now();
    const instance: ModelInstance = {
      id: newId(),
      modelDefinitionId: parsed.modelDefinitionId,
      state: parsed.initialState,
      createdAt: timestamp,
      updatedAt: timestamp,
      ...(isInProgress(parsed.initialState) ? { startedAt: timestamp } : {}),
    };
    await db.put("modelInstances", instance);
    return instance;
  }

  async updateInstanceState(
    id: string,
    state: ModelState,
  ): Promise<ModelInstance> {
    const db = await getDb();
    const instance = await requireInstance(db, id);
    const timestamp = now();
    const updated: ModelInstance = {
      ...instance,
      state,
      updatedAt: timestamp,
      startedAt:
        isInProgress(state) && !instance.startedAt
          ? timestamp
          : instance.startedAt,
      finishedAt: state === "finished" ? timestamp : instance.finishedAt,
    };
    await db.put("modelInstances", updated);
    return updated;
  }

  async moveInstance(
    id: string,
    modelDefinitionId: string,
  ): Promise<ModelInstance> {
    const db = await getDb();
    const instance = await requireInstance(db, id);
    if (!(await db.get("modelDefinitions", modelDefinitionId))) {
      throw new Error(`Model definition "${modelDefinitionId}" was not found.`);
    }
    const updated: ModelInstance = {
      ...instance,
      modelDefinitionId,
      updatedAt: now(),
    };
    await db.put("modelInstances", updated);
    return updated;
  }

  async updateInstanceDescription(
    id: string,
    description: string,
  ): Promise<ModelInstance> {
    const parsed = instanceDescriptionSchema.parse(description);
    const db = await getDb();
    const instance = await requireInstance(db, id);
    const updated: ModelInstance = {
      ...instance,
      description: parsed,
      updatedAt: now(),
    };
    await db.put("modelInstances", updated);
    return updated;
  }

  async uploadEvidenceImage(
    id: string,
    file: File,
  ): Promise<ModelInstance> {
    const validation = validateImageFile(file);
    if (!validation.ok) {
      throw new Error(
        validation.reason === "invalid-type"
          ? "Only PNG and JPG images are allowed."
          : "Image exceeds the maximum allowed size.",
      );
    }

    const db = await getDb();
    const instance = await requireInstance(db, id);
    if (instance.state !== "finished") {
      throw new Error(
        "Evidence images can only be uploaded once an instance is marked finished.",
      );
    }

    const previousBlobKey = instance.evidenceImage?.blobKey;
    const blobKey = newId();
    await db.put("images", file, blobKey);
    if (previousBlobKey) {
      await db.delete("images", previousBlobKey);
    }

    const updated: ModelInstance = {
      ...instance,
      evidenceImage: {
        blobKey,
        mimeType: file.type,
        sizeBytes: file.size,
        uploadedAt: now(),
      },
      updatedAt: now(),
    };
    await db.put("modelInstances", updated);
    return updated;
  }

  async getEvidenceImageBlob(blobKey: string): Promise<Blob | undefined> {
    const db = await getDb();
    return db.get("images", blobKey);
  }

  async saveAiAnalysis(
    id: string,
    analysis: AiAnalysis,
  ): Promise<ModelInstance> {
    const db = await getDb();
    const instance = await requireInstance(db, id);
    const updated: ModelInstance = {
      ...instance,
      aiAnalysis: analysis,
      updatedAt: now(),
    };
    await db.put("modelInstances", updated);
    return updated;
  }
}

export const modelRepository: ModelRepository = new IndexedDbModelRepository();
