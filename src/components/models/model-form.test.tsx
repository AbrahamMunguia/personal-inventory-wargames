import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { renderWithIntl } from "@/test/render-with-intl";
import { ModelForm } from "./model-form";
import type { ModelDefinition } from "@/lib/domain/types";

describe("ModelForm", () => {
  it("shows scale-specific fields and hides wargaming fields by default", () => {
    renderWithIntl(<ModelForm onSubmit={vi.fn()} />);

    expect(screen.getAllByText("Scale ratio").length).toBeGreaterThan(0);
    expect(screen.queryByLabelText("Points")).not.toBeInTheDocument();
  });

  it("blocks submission when the name is empty", async () => {
    const onSubmit = vi.fn();
    renderWithIntl(<ModelForm onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: "Add model" }));

    await waitFor(() => {
      expect(screen.getByText("Name is required.")).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits an edited freestyle definition with the updated name", async () => {
    const onSubmit = vi.fn();
    const definition: ModelDefinition = {
      id: "def-1",
      name: "Old Name",
      category: "freestyle",
      freestyle: { technique: "3D printed" },
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    renderWithIntl(<ModelForm definition={definition} onSubmit={onSubmit} />);

    const nameInput = screen.getByLabelText("Name");
    fireEvent.change(nameInput, { target: { value: "New Name" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "New Name",
        category: "freestyle",
        freestyle: { technique: "3D printed" },
      }),
    );
  });
});
