import { describe, it, expect, beforeEach } from "vitest";
import { modelRepository } from "@/lib/db/repository";
import { resetDbConnectionForTests } from "@/lib/db/client";
import { seedLogStore } from "@/lib/db/seed-log";
import { DB_NAME } from "@/lib/db/schema";
import { applyInventorySeed } from "./apply-seed";
import { parseInventoryFile } from "./inventory-file";
import type { InventoryEntry } from "./inventory-entry";

async function resetDatabase() {
  await resetDbConnectionForTests();
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => resolve();
  });
}

function seed(entries: InventoryEntry[]) {
  return applyInventorySeed(
    parseInventoryFile({ version: 1, defaults: { system: "Skirmish" }, entries }),
  );
}

const unit = (faction: string, name: string, quantity: number): InventoryEntry => ({
  faction,
  unit: name,
  quantity,
});

async function copiesOf(name: string) {
  const definition = (await modelRepository.listDefinitions()).find((d) => d.name === name);
  if (!definition) return undefined;
  return modelRepository.listInstances({ modelDefinitionId: definition.id });
}

beforeEach(async () => {
  await resetDatabase();
});

describe("applyInventorySeed", () => {
  it("creates one model per item with `quantity` backlog copies", async () => {
    const result = await seed([
      unit("Faction A", "Heavy Tank", 3),
      unit("Faction A", "Engineer", 2),
      unit("Faction A", "Commander", 1),
    ]);

    expect(result).toEqual({ createdDefinitions: 3, adoptedDefinitions: 0, createdInstances: 6, advancedInstances: 0 });
    const tank = (await modelRepository.listDefinitions()).find((d) => d.name === "Heavy Tank");
    expect(tank).toMatchObject({
      category: "wargaming",
      wargaming: { faction: "Faction A", system: "Skirmish" },
    });
    const copies = await copiesOf("Heavy Tank");
    expect(copies).toHaveLength(3);
    expect(copies?.every((c) => c.state === "backlog")).toBe(true);
  });

  it("honours ongoing / finished counts on first import", async () => {
    await seed([{ faction: "F", unit: "Squad", quantity: 4, ongoing: 1, finished: 2 }]);
    const states = (await copiesOf("Squad"))?.map((c) => c.state).sort();
    expect(states).toEqual(["backlog", "finished", "finished", "ongoing"]);
  });

  it("is idempotent across reloads", async () => {
    await seed([unit("F", "Tank", 2)]);
    const second = await seed([unit("F", "Tank", 2)]);
    expect(second.createdInstances).toBe(0);
    expect(second.createdDefinitions).toBe(0);
    expect(await copiesOf("Tank")).toHaveLength(2);
  });

  it("adds only the extra copies when the quantity goes up", async () => {
    await seed([unit("F", "Tank", 2)]);
    const tank = await copiesOf("Tank");
    await modelRepository.updateInstanceState(tank![0].id, "finished");

    const result = await seed([unit("F", "Tank", 5)]);
    expect(result.createdInstances).toBe(3);
    const states = (await copiesOf("Tank"))?.map((c) => c.state).sort();
    expect(states).toEqual(["backlog", "backlog", "backlog", "backlog", "finished"]);
  });

  it("never deletes copies when the quantity goes down", async () => {
    await seed([unit("F", "Tank", 3)]);
    await seed([unit("F", "Tank", 1)]);
    expect(await copiesOf("Tank")).toHaveLength(3);
  });

  it("does not resurrect a model deleted in the app", async () => {
    await seed([unit("F", "Bust", 0)]);
    const bust = (await modelRepository.listDefinitions()).find((d) => d.name === "Bust");
    await modelRepository.deleteDefinition(bust!.id);

    await seed([unit("F", "Bust", 0)]);
    await seed([unit("F", "Bust", 2)]);
    expect(await copiesOf("Bust")).toBeUndefined();
    expect((await seedLogStore.get("wargaming|f|bust"))?.appliedQuantity).toBe(2);
  });

  it("adopts a model already typed in the UI instead of duplicating it", async () => {
    const manual = await modelRepository.createDefinition({
      name: "rifle squad",
      category: "wargaming",
      wargaming: { faction: "faction a" },
    });
    await modelRepository.createInstance({ modelDefinitionId: manual.id });

    const result = await seed([unit("Faction A", "Rifle Squad", 3)]);
    expect(result).toEqual({ createdDefinitions: 0, adoptedDefinitions: 1, createdInstances: 2, advancedInstances: 0 });
    expect(await modelRepository.listDefinitions()).toHaveLength(1);
    expect(await modelRepository.listInstances({ modelDefinitionId: manual.id })).toHaveLength(3);
  });

  it("treats the same name in different factions as different models", async () => {
    await seed([unit("Faction A", "Captain", 1), unit("Faction B", "Captain", 1)]);
    expect(await modelRepository.listDefinitions()).toHaveLength(2);
  });

  const statesOf = async (name: string) =>
    (await copiesOf(name))?.map((c) => c.state).sort();
  const squad = (progress: { ongoing?: number; finished?: number }, quantity = 3): InventoryEntry => ({
    faction: "F",
    unit: "Squad",
    quantity,
    ...progress,
  });

  it("moves already imported copies forward when the file's progress changes", async () => {
    await seed([squad({})]);
    const result = await seed([squad({ ongoing: 1, finished: 1 })]);
    expect(result).toMatchObject({ createdInstances: 0, advancedInstances: 2 });
    expect(await statesOf("Squad")).toEqual(["backlog", "finished", "ongoing"]);
  });

  it("finishes the ongoing copy before an untouched one", async () => {
    await seed([squad({ ongoing: 1 })]);
    const started = (await copiesOf("Squad"))!.find((c) => c.state === "ongoing")!;
    const result = await seed([squad({ finished: 1 })]);
    expect(result.advancedInstances).toBe(1);
    expect(await statesOf("Squad")).toEqual(["backlog", "backlog", "finished"]);
    const after = (await copiesOf("Squad"))!.find((c) => c.id === started.id);
    expect(after?.state).toBe("finished");
  });

  it("never moves a copy back", async () => {
    await seed([squad({ finished: 3 })]);
    const result = await seed([squad({ ongoing: 1 })]);
    expect(result.advancedInstances).toBe(0);
    expect(await statesOf("Squad")).toEqual(["finished", "finished", "finished"]);
  });

  it("leaves app changes alone while the file's progress is unchanged", async () => {
    await seed([squad({ finished: 1 })]);
    const done = (await copiesOf("Squad"))!.find((c) => c.state === "finished")!;
    await modelRepository.updateInstanceState(done.id, "backlog");
    const result = await seed([squad({ finished: 1 })]);
    expect(result.advancedInstances).toBe(0);
    expect(await statesOf("Squad")).toEqual(["backlog", "backlog", "backlog"]);
  });

  it("applies the file's states to copies added by a quantity increase", async () => {
    await seed([squad({ finished: 1 }, 1)]);
    const result = await seed([squad({ finished: 1, ongoing: 1 }, 3)]);
    expect(result).toMatchObject({ createdInstances: 2, advancedInstances: 1 });
    expect(await statesOf("Squad")).toEqual(["backlog", "finished", "ongoing"]);
  });

  it("applies the file's states to an adopted model", async () => {
    const manual = await modelRepository.createDefinition({
      name: "Squad",
      category: "wargaming",
      wargaming: { faction: "F" },
    });
    await modelRepository.createInstance({ modelDefinitionId: manual.id });
    const result = await seed([squad({ finished: 2 })]);
    expect(result).toMatchObject({ createdInstances: 2, advancedInstances: 2 });
    expect(await statesOf("Squad")).toEqual(["backlog", "finished", "finished"]);
  });
});
