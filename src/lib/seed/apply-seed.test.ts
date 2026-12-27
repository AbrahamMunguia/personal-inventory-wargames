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
  it("creates one model per item with `quantity` unbuilt copies", async () => {
    const result = await seed([
      unit("Faction A", "Heavy Tank", 3),
      unit("Faction A", "Engineer", 2),
      unit("Faction A", "Commander", 1),
    ]);

    expect(result).toEqual({ createdDefinitions: 3, adoptedDefinitions: 0, createdInstances: 6, advancedInstances: 0, movedInstances: 0, repricedDefinitions: 0 });
    const tank = (await modelRepository.listDefinitions()).find((d) => d.name === "Heavy Tank");
    expect(tank).toMatchObject({
      category: "wargaming",
      wargaming: { faction: "Faction A", system: "Skirmish" },
    });
    const copies = await copiesOf("Heavy Tank");
    expect(copies).toHaveLength(3);
    expect(copies?.every((c) => c.state === "unbuilt")).toBe(true);
  });

  it("honours the per-stage counts on first import", async () => {
    await seed([{ faction: "F", unit: "Squad", quantity: 4, painting: 1, finished: 2 }]);
    const states = (await copiesOf("Squad"))?.map((c) => c.state).sort();
    expect(states).toEqual(["finished", "finished", "painting", "unbuilt"]);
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
    expect(states).toEqual(["finished", "unbuilt", "unbuilt", "unbuilt", "unbuilt"]);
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
    expect(result).toEqual({ createdDefinitions: 0, adoptedDefinitions: 1, createdInstances: 2, advancedInstances: 0, movedInstances: 0, repricedDefinitions: 0 });
    expect(await modelRepository.listDefinitions()).toHaveLength(1);
    expect(await modelRepository.listInstances({ modelDefinitionId: manual.id })).toHaveLength(3);
  });

  it("treats the same name in different factions as different models", async () => {
    await seed([unit("Faction A", "Captain", 1), unit("Faction B", "Captain", 1)]);
    expect(await modelRepository.listDefinitions()).toHaveLength(2);
  });

  const statesOf = async (name: string) =>
    (await copiesOf(name))?.map((c) => c.state).sort();
  const squad = (progress: { painting?: number; finished?: number }, quantity = 3): InventoryEntry => ({
    faction: "F",
    unit: "Squad",
    quantity,
    ...progress,
  });

  it("moves already imported copies forward when the file's progress changes", async () => {
    await seed([squad({})]);
    const result = await seed([squad({ painting: 1, finished: 1 })]);
    expect(result).toMatchObject({ createdInstances: 0, advancedInstances: 2 });
    expect(await statesOf("Squad")).toEqual(["finished", "painting", "unbuilt"]);
  });

  it("finishes the copy being painted before an untouched one", async () => {
    await seed([squad({ painting: 1 })]);
    const started = (await copiesOf("Squad"))!.find((c) => c.state === "painting")!;
    const result = await seed([squad({ finished: 1 })]);
    expect(result.advancedInstances).toBe(1);
    expect(await statesOf("Squad")).toEqual(["finished", "unbuilt", "unbuilt"]);
    const after = (await copiesOf("Squad"))!.find((c) => c.id === started.id);
    expect(after?.state).toBe("finished");
  });

  it("never moves a copy back", async () => {
    await seed([squad({ finished: 3 })]);
    const result = await seed([squad({ painting: 1 })]);
    expect(result.advancedInstances).toBe(0);
    expect(await statesOf("Squad")).toEqual(["finished", "finished", "finished"]);
  });

  it("leaves app changes alone while the file's progress is unchanged", async () => {
    await seed([squad({ finished: 1 })]);
    const done = (await copiesOf("Squad"))!.find((c) => c.state === "finished")!;
    await modelRepository.updateInstanceState(done.id, "unbuilt");
    const result = await seed([squad({ finished: 1 })]);
    expect(result.advancedInstances).toBe(0);
    expect(await statesOf("Squad")).toEqual(["unbuilt", "unbuilt", "unbuilt"]);
  });

  it("applies the file's states to copies added by a quantity increase", async () => {
    await seed([squad({ finished: 1 }, 1)]);
    const result = await seed([squad({ finished: 1, painting: 1 }, 3)]);
    expect(result).toMatchObject({ createdInstances: 2, advancedInstances: 1 });
    expect(await statesOf("Squad")).toEqual(["finished", "painting", "unbuilt"]);
  });

  it("applies the file's states to an adopted model", async () => {
    const manual = await modelRepository.createDefinition({
      name: "Squad",
      category: "wargaming",
      wargaming: { faction: "F" },
    });
    await modelRepository.createInstance({ modelDefinitionId: manual.id });
    const result = await seed([squad({ finished: 2 })]);
    expect(result).toMatchObject({ createdInstances: 2, advancedInstances: 2, movedInstances: 0, repricedDefinitions: 0 });
    expect(await statesOf("Squad")).toEqual(["finished", "finished", "unbuilt"]);
  });

  it("places copies at every stage and moves the furthest along first", async () => {
    await seed([{ ...squad({}, 4), building: 1, painting: 1, finished: 1 }]);
    expect(await statesOf("Squad")).toEqual(["building", "finished", "painting", "unbuilt"]);

    const building = (await copiesOf("Squad"))!.find((c) => c.state === "building")!;
    const result = await seed([{ ...squad({}, 4), painting: 2, finished: 1 }]);
    expect(result.advancedInstances).toBe(1);
    const after = (await copiesOf("Squad"))!.find((c) => c.id === building.id);
    expect(after?.state).toBe("painting");
  });

  const pointsOf = async (name: string) => {
    const found = (await modelRepository.listDefinitions()).find((d) => d.name === name);
    return found?.category === "wargaming" ? found.wargaming.points : undefined;
  };

  it("sets points added to the file later, and follows later changes", async () => {
    await seed([unit("F", "Tank", 1)]);
    const result = await seed([{ faction: "F", unit: "Tank", quantity: 1, points: 40 }]);
    expect(result).toMatchObject({ repricedDefinitions: 1, createdInstances: 0 });
    expect(await pointsOf("Tank")).toBe(40);

    await seed([{ faction: "F", unit: "Tank", quantity: 1, points: 45 }]);
    expect(await pointsOf("Tank")).toBe(45);
    const again = await seed([{ faction: "F", unit: "Tank", quantity: 1, points: 45 }]);
    expect(again.repricedDefinitions).toBe(0);
  });

  it("keeps points typed in the app", async () => {
    await seed([unit("F", "Tank", 1)]);
    const tank = (await modelRepository.listDefinitions())[0];
    await modelRepository.updateDefinition(tank.id, {
      name: "Tank",
      category: "wargaming",
      wargaming: { faction: "F", points: 99 },
    });
    const result = await seed([{ faction: "F", unit: "Tank", quantity: 1, points: 40 }]);
    expect(result.repricedDefinitions).toBe(0);
    expect(await pointsOf("Tank")).toBe(99);
  });

  const splitInto = (...names: string[]): InventoryEntry[] =>
    names.map((name) => ({ faction: "F", unit: name, quantity: 2, splitFrom: ["Trooper"] }));

  it("moves copies of a generic model into the units it was split into", async () => {
    await seed([unit("F", "Trooper", 4)]);
    const [first] = (await copiesOf("Trooper"))!;
    await modelRepository.updateInstanceState(first.id, "painting");
    await modelRepository.updateInstanceDescription(first.id, "blue armour");

    const file = splitInto("Trooper (Rifle)", "Trooper (Sword)");
    const result = await seed(file);
    expect(result).toMatchObject({ movedInstances: 4, createdInstances: 0 });
    expect(await copiesOf("Trooper")).toBeUndefined();
    expect(await copiesOf("Trooper (Rifle)")).toHaveLength(2);
    expect(await copiesOf("Trooper (Sword)")).toHaveLength(2);
    expect(await modelRepository.getInstance(first.id)).toMatchObject({
      state: "painting",
      description: "blue armour",
    });

    expect(await seed(file)).toMatchObject({ movedInstances: 0, createdInstances: 0 });
  });

  it("creates the split units normally in a new browser", async () => {
    const result = await seed(splitInto("Trooper (Rifle)", "Trooper (Sword)"));
    expect(result).toMatchObject({ movedInstances: 0, createdInstances: 4 });
  });

  it("keeps extra copies the owner added to the generic model", async () => {
    await seed([unit("F", "Trooper", 4)]);
    const id = (await copiesOf("Trooper"))![0].modelDefinitionId;
    await modelRepository.createInstance({ modelDefinitionId: id });
    await seed(splitInto("Trooper (Rifle)", "Trooper (Sword)"));
    expect(await copiesOf("Trooper")).toHaveLength(1);
  });
});
