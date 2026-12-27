import { describe, it, expect, vi, beforeEach } from "vitest";
import { waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderWithIntl } from "@/test/render-with-intl";
import { InventorySeeder } from "./inventory-seeder";

const runInventorySeed = vi.hoisted(() => vi.fn());
vi.mock("@/lib/seed/run-seed", () => ({ runInventorySeed }));

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

function renderSeeder() {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  renderWithIntl(
    <QueryClientProvider client={client}>
      <InventorySeeder />
    </QueryClientProvider>,
  );
  return invalidate;
}

beforeEach(() => {
  runInventorySeed.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
});

describe("InventorySeeder", () => {
  it("refreshes queries and announces new copies", async () => {
    runInventorySeed.mockResolvedValue({
      createdDefinitions: 3,
      adoptedDefinitions: 0,
      createdInstances: 6,
      advancedInstances: 0,
      movedInstances: 0,
      repricedDefinitions: 0,
    });
    const invalidate = renderSeeder();

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Inventory file: added 6 tracked copies."),
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["modelDefinitions"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["modelInstances"] });
  });

  it("refreshes queries and announces state changes", async () => {
    runInventorySeed.mockResolvedValue({
      createdDefinitions: 0,
      adoptedDefinitions: 0,
      createdInstances: 0,
      advancedInstances: 6,
      movedInstances: 0,
      repricedDefinitions: 0,
    });
    const invalidate = renderSeeder();

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Inventory file: updated the state of 6 tracked copies.",
      ),
    );
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["modelInstances"] });
  });

  it("stays quiet when nothing changed", async () => {
    runInventorySeed.mockResolvedValue({
      createdDefinitions: 0,
      adoptedDefinitions: 0,
      createdInstances: 0,
      advancedInstances: 0,
      movedInstances: 0,
      repricedDefinitions: 0,
    });
    const invalidate = renderSeeder();
    await waitFor(() => expect(runInventorySeed).toHaveBeenCalled());
    await Promise.resolve();
    expect(toast.success).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("reports an invalid inventory file", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    runInventorySeed.mockRejectedValue(new Error("bad file"));
    renderSeeder();
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
