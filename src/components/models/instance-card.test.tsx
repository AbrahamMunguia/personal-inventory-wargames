import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "@/test/render-with-intl";
import { InstanceCard } from "./instance-card";

describe("InstanceCard", () => {
  it("formats dates with the shared 'medium' format", () => {
    const onError = vi.spyOn(console, "error").mockImplementation(() => {});
    renderWithIntl(
      <InstanceCard
        instance={{
          id: "i",
          modelDefinitionId: "d",
          state: "finished",
          createdAt: "2026-01-01T12:00:00.000Z",
          updatedAt: "2026-01-01T12:00:00.000Z",
          finishedAt: "2026-03-15T12:00:00.000Z",
        }}
      />,
    );
    expect(screen.getByText("Finished Mar 15, 2026")).toBeInTheDocument();
    expect(onError).not.toHaveBeenCalled();
    onError.mockRestore();
  });
});
