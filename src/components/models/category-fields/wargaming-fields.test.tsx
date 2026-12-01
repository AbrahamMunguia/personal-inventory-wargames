import { describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithIntl } from "@/test/render-with-intl";
import { ModelForm } from "../model-form";
import type { ModelDefinition } from "@/lib/domain/types";

vi.mock("@alpaca-software/40kdc-data", () => ({
  units: { findAll: () => [], getAny: () => undefined },
  baseUnitPoints: () => undefined,
  pointsTierMissing: () => true,
}));

const definition: ModelDefinition = {
  id: "def-1",
  name: "Rifle Squad",
  category: "wargaming",
  wargaming: { faction: "Faction A", points: 90, squadSize: 5, system: "Skirmish" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("WargamingFields", () => {
  it("submits an edited faction", async () => {
    const onSubmit = vi.fn();
    renderWithIntl(<ModelForm definition={definition} onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText("Faction / army"), {
      target: { value: "Faction B" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      category: "wargaming",
      wargaming: { faction: "Faction B", points: 90, squadSize: 5 },
    });
  });

  it("prefills faction, points, squad size and system when editing", () => {
    renderWithIntl(<ModelForm definition={definition} onSubmit={vi.fn()} />);
    expect(screen.getByLabelText("Faction / army")).toHaveValue("Faction A");
    expect(screen.getByLabelText("Points")).toHaveValue(90);
    expect(screen.getByLabelText("Squad size")).toHaveValue(5);
    expect(screen.getByLabelText("Game system")).toHaveValue("Skirmish");
  });

  it("hides the 40kdc unit lookup by default", () => {
    renderWithIntl(<ModelForm definition={definition} onSubmit={vi.fn()} />);
    expect(screen.queryByText("Look up a unit (40kdc dataset)")).not.toBeInTheDocument();
  });

  it("shows the lookup with its disclaimer when the feature flag is on", () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_40KDC_LOOKUP", "true");
    renderWithIntl(<ModelForm definition={definition} onSubmit={vi.fn()} />);
    expect(screen.getByText("Look up a unit (40kdc dataset)")).toBeInTheDocument();
    expect(
      screen.getByText(/Not affiliated with or endorsed by Games Workshop/),
    ).toBeInTheDocument();
  });
});
