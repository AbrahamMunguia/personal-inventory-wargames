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

  it("upgrades a v1 database to v2 without losing data", async () => {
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
});
