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
      name: "Stormtrooper Squad",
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
      initialState: "ongoing",
    });

    expect(a.state).toBe("backlog");
    expect(b.state).toBe("ongoing");
    expect(b.startedAt).toBeTruthy();

    const finished = await modelRepository.updateInstanceState(a.id, "finished");
    expect(finished.state).toBe("finished");
    expect(finished.finishedAt).toBeTruthy();

    const stillOngoing = await modelRepository.getInstance(b.id);
    expect(stillOngoing?.state).toBe("ongoing");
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
