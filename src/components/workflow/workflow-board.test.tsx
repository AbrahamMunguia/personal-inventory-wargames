import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "@/test/render-with-intl";
import { WorkflowBoard } from "./workflow-board";
import type { ModelDefinition, ModelInstance } from "@/lib/domain/types";

const definitions: ModelDefinition[] = [
  {
    id: "def-1",
    name: "ElGrande Tank",
    category: "scale",
    scale: { scaleRatio: "1:35" },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

const instances: ModelInstance[] = [
  {
    id: "inst-unbuilt",
    modelDefinitionId: "def-1",
    state: "unbuilt",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "inst-finished",
    modelDefinitionId: "def-1",
    state: "finished",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    finishedAt: "2026-01-02T00:00:00.000Z",
  },
];

vi.mock("@/lib/query/hooks", () => ({
  useModelInstances: () => ({ data: instances }),
  useModelDefinitions: () => ({ data: definitions }),
  useUpdateInstanceState: () => ({ mutate: vi.fn() }),
}));

describe("WorkflowBoard", () => {
  it("groups instances of the same model into their respective state columns", () => {
    renderWithIntl(<WorkflowBoard />);

    const unbuiltHeading = screen.getByRole("heading", { name: "Unbuilt" });
    const paintingHeading = screen.getByRole("heading", { name: "Painting" });
    const finishedHeading = screen.getByRole("heading", { name: "Finished" });

    const cardNames = screen.getAllByText("ElGrande Tank");
    expect(cardNames).toHaveLength(2);

    expect(unbuiltHeading.parentElement).toContainElement(cardNames[0]);
    expect(paintingHeading.parentElement?.textContent).toContain("Nothing here yet.");
    expect(finishedHeading.parentElement).toContainElement(cardNames[1]);
  });
});
