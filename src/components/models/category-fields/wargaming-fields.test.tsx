import { describe, it, expect, vi, afterEach } from "vitest";
import { screen } from "@testing-library/react";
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
  wargaming: { points: 90, squadSize: 5, system: "Skirmish" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("WargamingFields", () => {
  it("prefills points, squad size and system when editing", () => {
    renderWithIntl(<ModelForm definition={definition} onSubmit={vi.fn()} />);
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
