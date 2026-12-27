import { openDB, type IDBPDatabase, type IDBPTransaction, type StoreNames } from "idb";
import type { ModelState } from "@/lib/domain/types";
import { AppDBSchema, DB_NAME, DB_VERSION, type SeedLogEntry } from "./schema";

type UpgradeTransaction = IDBPTransaction<
  AppDBSchema,
  StoreNames<AppDBSchema>[],
  "versionchange"
>;

/** Stages used up to v2 → their equivalent since v3 ("finished" is unchanged). */
const V2_STATES: Record<string, ModelState> = {
  backlog: "unbuilt",
  ongoing: "painting",
};

/** v3: backlog / ongoing / finished became four hobby stages. */
async function migrateToHobbyStages(tx: UpgradeTransaction): Promise<void> {
  const instances = tx.objectStore("modelInstances");
  for (const instance of await instances.getAll()) {
    const state = V2_STATES[instance.state];
    if (state) await instances.put({ ...instance, state });
  }

  // Keep what was already applied from the inventory file, so the renamed
  // counts are not mistaken for a change and re-applied over the app's data.
  const seedLog = tx.objectStore("seedLog");
  for (const entry of await seedLog.getAll()) {
    const { appliedOngoing, appliedFinished, ...rest } =
      entry as SeedLogEntry & {
        appliedOngoing?: number;
        appliedFinished?: number;
      };
    await seedLog.put({
      ...rest,
      appliedProgress: {
        painting: appliedOngoing ?? 0,
        finished: appliedFinished ?? 0,
      },
    });
  }
}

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
      async upgrade(db, oldVersion, _newVersion, tx) {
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
        if (oldVersion >= 1 && oldVersion < 3) {
          await migrateToHobbyStages(tx);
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
