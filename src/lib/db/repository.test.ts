import { describe, it, expect, beforeEach } from "vitest";
// fake-indexeddb's structured clone only round-trips node:buffer's Blob/File
// correctly under jsdom - jsdom's own File comes back as an empty object.
// Real browsers implement IndexedDB blob storage correctly either way; this
// only affects how test fixtures are constructed.
import { File as NodeFile } from "node:buffer";
import { modelRepository } from "./repository";
import { resetDbConnectionForTests } from "./client";
import { DB_NAME } from "./schema";
import { maxImageSizeBytes } from "@/config/env";

function testFile(bytes: number, name: string, type: string): File {
  return new NodeFile([new Uint8Array(bytes)], name, { type }) as unknown as File;
}

async function resetDatabase() {
  await resetDbConnectionForTests();
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => resolve();
  });
}

beforeEach(async () => {
  await resetDatabase();
});

describe("model definitions", () => {
  it("creates and lists a scale definition", async () => {
    const definition = await modelRepository.createDefinition({
      name: "ElGrande Tank",
      category: "scale",
      scale: { scaleRatio: "1:35" },
    });
    expect(definition.id).toBeTruthy();

    const all = await modelRepository.listDefinitions();
    expect(all).toHaveLength(1);
    expect(all[0].name).toBe("ElGrande Tank");
  });

  it("rejects a definition with an empty name", async () => {
    await expect(
      modelRepository.createDefinition({
        name: "",
        category: "freestyle",
      }),
    ).rejects.toThrow();
  });

  it("prevents deleting a definition that still has tracked instances", async () => {
    const definition = await modelRepository.createDefinition({
      name: "Rifle Squad",
      category: "wargaming",
      wargaming: { points: 100, squadSize: 5 },
    });
    await modelRepository.createInstance({ modelDefinitionId: definition.id });

    await expect(modelRepository.deleteDefinition(definition.id)).rejects.toThrow();
  });

  it("allows deleting a definition once it has no instances", async () => {
    const definition = await modelRepository.createDefinition({
      name: "Lone bust",
      category: "freestyle",
    });
    await modelRepository.deleteDefinition(definition.id);
    expect(await modelRepository.getDefinition(definition.id)).toBeUndefined();
  });
});

describe("model instances", () => {
  it("tracks repeated instances of the same definition independently", async () => {
    const definition = await modelRepository.createDefinition({
      name: "ElGrande Tank",
      category: "scale",
      scale: { scaleRatio: "1:35" },
    });

    const a = await modelRepository.createInstance({
      modelDefinitionId: definition.id,
    });
    const b = await modelRepository.createInstance({
      modelDefinitionId: definition.id,
      initialState: "painting",
    });

    expect(a.state).toBe("unbuilt");
    expect(b.state).toBe("painting");
    expect(b.startedAt).toBeTruthy();

    const finished = await modelRepository.updateInstanceState(a.id, "finished");
    expect(finished.state).toBe("finished");
    expect(finished.finishedAt).toBeTruthy();

    const stillPainting = await modelRepository.getInstance(b.id);
    expect(stillPainting?.state).toBe("painting");
  });

  it("only allows uploading an evidence image once an instance is finished", async () => {
    const definition = await modelRepository.createDefinition({
      name: "Freestyle bust",
      category: "freestyle",
    });
    const instance = await modelRepository.createInstance({
      modelDefinitionId: definition.id,
    });
    const file = testFile(10, "photo.png", "image/png");

    await expect(
      modelRepository.uploadEvidenceImage(instance.id, file),
    ).rejects.toThrow();

    await modelRepository.updateInstanceState(instance.id, "finished");
    const updated = await modelRepository.uploadEvidenceImage(instance.id, file);
    expect(updated.evidenceImage?.mimeType).toBe("image/png");

    const blob = await modelRepository.getEvidenceImageBlob(
      updated.evidenceImage!.blobKey,
    );
    expect(blob?.size).toBe(10);
    expect(blob?.type).toBe("image/png");
  });

  it("rejects an image with a disallowed type", async () => {
    const definition = await modelRepository.createDefinition({
      name: "Freestyle bust",
      category: "freestyle",
    });
    const instance = await modelRepository.createInstance({
      modelDefinitionId: definition.id,
    });
    await modelRepository.updateInstanceState(instance.id, "finished");

    const wrongType = testFile(10, "photo.gif", "image/gif");
    await expect(
      modelRepository.uploadEvidenceImage(instance.id, wrongType),
    ).rejects.toThrow();
  });

  it("rejects an image over the configured size limit", async () => {
    const definition = await modelRepository.createDefinition({
      name: "Freestyle bust",
      category: "freestyle",
    });
    const instance = await modelRepository.createInstance({
      modelDefinitionId: definition.id,
    });
    await modelRepository.updateInstanceState(instance.id, "finished");

    const tooLarge = testFile(maxImageSizeBytes + 1, "photo.png", "image/png");
    await expect(
      modelRepository.uploadEvidenceImage(instance.id, tooLarge),
    ).rejects.toThrow();
  });
});

describe("definition updates and filters", () => {
  it("updates a definition but keeps its id and createdAt", async () => {
    const created = await modelRepository.createDefinition({
      name: "Old",
      category: "freestyle",
    });
    const updated = await modelRepository.updateDefinition(created.id, {
      name: "New",
      category: "scale",
      scale: { scaleRatio: "1:72" },
    });

    expect(updated.id).toBe(created.id);
    expect(updated.createdAt).toBe(created.createdAt);
    expect(updated).toMatchObject({ name: "New", category: "scale" });
    expect(await modelRepository.getDefinition(created.id)).toEqual(updated);
  });

  it("fails to update a missing definition", async () => {
    await expect(
      modelRepository.updateDefinition("missing", { name: "X", category: "freestyle" }),
    ).rejects.toThrow(/not found/);
  });

  it("filters definitions by category", async () => {
    await modelRepository.createDefinition({
      name: "Tank",
      category: "scale",
      scale: { scaleRatio: "1:35" },
    });
    await modelRepository.createDefinition({ name: "Bust", category: "freestyle" });

    const scale = await modelRepository.listDefinitions({ category: "scale" });
    expect(scale.map((d) => d.name)).toEqual(["Tank"]);
  });
});

describe("instance details", () => {
  async function finishedInstance() {
    const definition = await modelRepository.createDefinition({
      name: "Bust",
      category: "freestyle",
    });
    const instance = await modelRepository.createInstance({
      modelDefinitionId: definition.id,
    });
    return modelRepository.updateInstanceState(instance.id, "finished");
  }

  it("refuses to create an instance for an unknown definition", async () => {
    await expect(
      modelRepository.createInstance({ modelDefinitionId: "missing" }),
    ).rejects.toThrow(/not found/);
  });

  it("filters instances by state and definition", async () => {
    const finished = await finishedInstance();
    const other = await modelRepository.createDefinition({ name: "Other", category: "freestyle" });
    await modelRepository.createInstance({ modelDefinitionId: other.id });

    expect(
      (await modelRepository.listInstances({ state: "finished" })).map((i) => i.id),
    ).toEqual([finished.id]);
    expect(
      await modelRepository.listInstances({ modelDefinitionId: other.id }),
    ).toHaveLength(1);
  });

  it("keeps the original startedAt when an instance goes back to painting", async () => {
    const definition = await modelRepository.createDefinition({ name: "X", category: "freestyle" });
    const instance = await modelRepository.createInstance({
      modelDefinitionId: definition.id,
      initialState: "painting",
    });
    await modelRepository.updateInstanceState(instance.id, "unbuilt");
    const again = await modelRepository.updateInstanceState(instance.id, "painting");
    expect(again.startedAt).toBe(instance.startedAt);
  });

  it("saves trimmed notes and rejects notes that are too long", async () => {
    const instance = await finishedInstance();
    const updated = await modelRepository.updateInstanceDescription(instance.id, "  Nice wash  ");
    expect(updated.description).toBe("Nice wash");

    await expect(
      modelRepository.updateInstanceDescription(instance.id, "a".repeat(4001)),
    ).rejects.toThrow();
  });

  it("replaces an evidence image and deletes the previous blob", async () => {
    const instance = await finishedInstance();
    const first = await modelRepository.uploadEvidenceImage(
      instance.id,
      testFile(10, "a.png", "image/png"),
    );
    const second = await modelRepository.uploadEvidenceImage(
      instance.id,
      testFile(20, "b.jpg", "image/jpeg"),
    );

    expect(second.evidenceImage?.blobKey).not.toBe(first.evidenceImage?.blobKey);
    expect(
      await modelRepository.getEvidenceImageBlob(first.evidenceImage!.blobKey),
    ).toBeUndefined();
    expect(
      (await modelRepository.getEvidenceImageBlob(second.evidenceImage!.blobKey))?.size,
    ).toBe(20);
  });

  it("stores an AI analysis on the instance", async () => {
    const instance = await finishedInstance();
    const analysis = {
      summary: "Good",
      comparedInstanceIds: [],
      provider: "mock",
      generatedAt: "2026-01-01T00:00:00.000Z",
    };
    const updated = await modelRepository.saveAiAnalysis(instance.id, analysis);
    expect(updated.aiAnalysis).toEqual(analysis);
  });
});
