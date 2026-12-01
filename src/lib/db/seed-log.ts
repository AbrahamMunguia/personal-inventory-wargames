import { getDb } from "./client";
import type { SeedLogEntry } from "./schema";

export interface SeedLogStore {
  get(seedKey: string): Promise<SeedLogEntry | undefined>;
  put(entry: SeedLogEntry): Promise<void>;
  list(): Promise<SeedLogEntry[]>;
}

export const seedLogStore: SeedLogStore = {
  async get(seedKey) {
    const db = await getDb();
    return db.get("seedLog", seedKey);
  },
  async put(entry) {
    const db = await getDb();
    await db.put("seedLog", entry);
  },
  async list() {
    const db = await getDb();
    return db.getAll("seedLog");
  },
};
