import { describe, it, expect, vi, beforeEach } from "vitest";

const apply = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    createdDefinitions: 0,
    adoptedDefinitions: 0,
    createdInstances: 0,
    advancedInstances: 0,
    movedInstances: 0,
    repricedDefinitions: 0,
  }),
);
vi.mock("./apply-seed", () => ({ applyInventorySeed: apply }));

import { resetInventorySeedForTests, runInventorySeed } from "./run-seed";

beforeEach(() => {
  apply.mockClear();
  resetInventorySeedForTests();
});

describe("runInventorySeed", () => {
  it("parses the bundled inventory file and applies it only once", async () => {
    await Promise.all([runInventorySeed(), runInventorySeed()]);
    await runInventorySeed();

    expect(apply).toHaveBeenCalledTimes(1);
    const items = apply.mock.calls[0][0];
    expect(items.length).toBeGreaterThan(0);
    expect(items[0]).toHaveProperty("key");
  });
});
