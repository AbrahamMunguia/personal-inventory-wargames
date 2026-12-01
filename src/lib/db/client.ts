import { openDB, type IDBPDatabase } from "idb";
import { AppDBSchema, DB_NAME, DB_VERSION } from "./schema";

let dbPromise: Promise<IDBPDatabase<AppDBSchema>> | null = null;

export function getDb(): Promise<IDBPDatabase<AppDBSchema>> {
  if (typeof indexedDB === "undefined") {
    throw new Error(
      "IndexedDB is not available in this environment. The model repository must be used from client code.",
    );
  }

  if (!dbPromise) {
    dbPromise = openDB<AppDBSchema>(DB_NAME, DB_VERSION, {
      // Incremental migrations: each block runs once per browser, in order.
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          const definitions = db.createObjectStore("modelDefinitions", {
            keyPath: "id",
          });
          definitions.createIndex("by-category", "category");

          const instances = db.createObjectStore("modelInstances", {
            keyPath: "id",
          });
          instances.createIndex("by-definition", "modelDefinitionId");
          instances.createIndex("by-state", "state");

          db.createObjectStore("images");
        }
        if (oldVersion < 2) {
          db.createObjectStore("seedLog", { keyPath: "seedKey" });
        }
      },
    });
  }

  return dbPromise;
}

/** Test-only escape hatch so each test can start from a clean connection. */
export async function resetDbConnectionForTests(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
}
