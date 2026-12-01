import { describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { renderWithIntl } from "@/test/render-with-intl";
import type { ModelDefinition, ModelInstance } from "@/lib/domain/types";
import { ExportInventoryButton } from "./export-inventory-button";

const data = vi.hoisted(() => ({
  definitions: [] as ModelDefinition[],
  instances: [] as ModelInstance[],
}));

vi.mock("@/lib/query/hooks", () => ({
  useModelDefinitions: () => ({ data: data.definitions }),
  useModelInstances: () => ({ data: data.instances }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ExportInventoryButton", () => {
  it("is disabled when there is nothing to export", () => {
    data.definitions = [];
    renderWithIntl(<ExportInventoryButton />);
    expect(screen.getByRole("button", { name: "Export inventory" })).toBeDisabled();
  });

  it("downloads inventory.json with the current models", async () => {
    const ts = "2026-01-01T00:00:00.000Z";
    data.definitions = [
      {
        id: "d",
        name: "Rifle Squad",
        category: "wargaming",
        wargaming: { faction: "Faction A" },
        createdAt: ts,
        updatedAt: ts,
      },
    ];
    data.instances = [
      { id: "i", modelDefinitionId: "d", state: "backlog", createdAt: ts, updatedAt: ts },
    ];

    let blob: Blob | undefined;
    vi.spyOn(URL, "createObjectURL").mockImplementation((value) => {
      blob = value as Blob;
      return "blob:inventory";
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe("inventory.json");
        expect(this.href).toBe("blob:inventory");
      });

    renderWithIntl(<ExportInventoryButton />);
    fireEvent.click(screen.getByRole("button", { name: "Export inventory" }));

    expect(click).toHaveBeenCalledTimes(1);
    expect(JSON.parse(await blob!.text())).toEqual({
      $schema: "./inventory.schema.json",
      version: 1,
      entries: [{ faction: "Faction A", unit: "Rifle Squad", quantity: 1 }],
    });
  });
});
