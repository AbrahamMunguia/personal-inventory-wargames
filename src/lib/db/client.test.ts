import { describe, it, expect, beforeEach } from "vitest";
import { openDB } from "idb";
import { getDb, resetDbConnectionForTests } from "./client";
import { DB_NAME, DB_VERSION } from "./schema";

beforeEach(async () => {
  await resetDbConnectionForTests();
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onblocked = () => resolve();
  });
});

describe("IndexedDB migrations", () => {
  it("creates every store on a fresh database", async () => {
    const db = await getDb();
    expect(db.version).toBe(DB_VERSION);
    expect([...db.objectStoreNames].sort()).toEqual(
      ["images", "modelDefinitions", "modelInstances", "seedLog"].sort(),
    );
  });

  it("upgrades a v1 database without losing data", async () => {
    const v1 = await openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore("modelDefinitions", { keyPath: "id" }).createIndex(
          "by-category",
          "category",
        );
        const instances = db.createObjectStore("modelInstances", { keyPath: "id" });
        instances.createIndex("by-definition", "modelDefinitionId");
        instances.createIndex("by-state", "state");
        db.createObjectStore("images");
      },
    });
    await v1.put("modelDefinitions", { id: "old", name: "Kept", category: "freestyle" });
    v1.close();

    const db = await getDb();
    expect(db.objectStoreNames.contains("seedLog")).toBe(true);
    expect(await db.get("modelDefinitions", "old")).toMatchObject({ name: "Kept" });
  });

  it("maps v2 states to hobby stages and keeps the seed log's progress", async () => {
    const v2 = await openDB(DB_NAME, 2, {
      upgrade(db) {
        db.createObjectStore("modelDefinitions", { keyPath: "id" });
        const instances = db.createObjectStore("modelInstances", { keyPath: "id" });
        instances.createIndex("by-definition", "modelDefinitionId");
        instances.createIndex("by-state", "state");
        db.createObjectStore("images");
        db.createObjectStore("seedLog", { keyPath: "seedKey" });
      },
    });
    const startedAt = "2026-01-01T00:00:00.000Z";
    await v2.put("modelInstances", { id: "a", modelDefinitionId: "d", state: "backlog" });
    await v2.put("modelInstances", { id: "b", modelDefinitionId: "d", state: "ongoing", startedAt, description: "Notes" });
    await v2.put("modelInstances", { id: "c", modelDefinitionId: "d", state: "finished" });
    await v2.put("seedLog", { seedKey: "k", definitionId: "d", appliedQuantity: 3, appliedOngoing: 1, appliedFinished: 1 });
    v2.close();

    const db = await getDb();
    const states = (await db.getAll("modelInstances")).map((i) => i.state);
    expect(states).toEqual(["unbuilt", "painting", "finished"]);
    expect(await db.get("modelInstances", "b")).toMatchObject({ startedAt, description: "Notes" });
    expect(await db.countFromIndex("modelInstances", "by-state", "painting")).toBe(1);
    expect(await db.get("seedLog", "k")).toEqual({
      seedKey: "k",
      definitionId: "d",
      appliedQuantity: 3,
      appliedProgress: { painting: 1, finished: 1 },
    });
  });
});
