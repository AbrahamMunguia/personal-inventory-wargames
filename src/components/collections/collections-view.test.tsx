import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { renderWithIntl } from "@/test/render-with-intl";
import type { ModelDefinition, ModelInstance } from "@/lib/domain/types";
import type { UnitPointsResolver } from "@/lib/wargaming/unit-points";
import { CollectionsView } from "./collections-view";

const ts = "2026-01-01T00:00:00.000Z";
const data = vi.hoisted(() => ({
  definitions: [] as ModelDefinition[],
  instances: [] as ModelInstance[],
}));

vi.mock("@/lib/query/hooks", () => ({
  useModelDefinitions: () => ({ data: data.definitions }),
  useModelInstances: () => ({ data: data.instances }),
}));

// The 40kdc dataset is off by default: no resolver, models' own points.
const points = vi.hoisted(() => ({
  state: { resolver: undefined, isLoading: false, isError: false } as {
    resolver?: UnitPointsResolver;
    isLoading: boolean;
    isError: boolean;
  },
}));

vi.mock("@/lib/wargaming/use-unit-points", () => ({
  useUnitPointsResolver: (enabled: boolean) =>
    enabled ? points.state : { resolver: undefined, isLoading: false, isError: false },
}));

const fakeResolver: UnitPointsResolver = {
  edition: { edition: "11th", effectiveDate: "2026-10-14" },
  resolve: ({ name }) =>
    ({
      "Repulsor Executioner": { unitId: "rx", unitName: "Repulsor Executioner", points: 260, modelCount: 1 },
      Techmarine: { unitId: "tm", unitName: "Techmarine", points: 55, modelCount: 1 },
      Boyz: { unitId: "bz", unitName: "Boyz Mob", points: 80, modelCount: 10 },
    })[name],
};

function unit(id: string, name: string, faction: string, points?: number, system = "Warhammer 40,000"): ModelDefinition {
  return {
    id,
    name,
    category: "wargaming",
    wargaming: { faction, system, points },
    createdAt: ts,
    updatedAt: ts,
  };
}

function copy(id: string, definitionId: string, state: ModelInstance["state"]): ModelInstance {
  return { id, modelDefinitionId: definitionId, state, createdAt: ts, updatedAt: ts };
}

beforeEach(() => {
  points.state = { resolver: undefined, isLoading: false, isError: false };
  data.definitions = [
    unit("r", "Repulsor Executioner", "Space Marines", 220),
    unit("t", "Techmarine", "Space Marines", 55),
    unit("g", "Roboute Guilliman", "Space Marines", 340),
    unit("b", "Boyz", "Orks", 85),
    unit("x", "RX Unit", "Federation", undefined, "Gundam Assemble"),
  ];
  data.instances = [
    copy("r1", "r", "unbuilt"),
    copy("r2", "r", "unbuilt"),
    copy("r3", "r", "unbuilt"),
    copy("t1", "t", "painting"),
    copy("t2", "t", "unbuilt"),
    copy("g1", "g", "finished"),
    copy("b1", "b", "unbuilt"),
  ];
});

function unitNames(container: HTMLElement = document.body) {
  return within(container)
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent?.replace(/×\d+$/, ""));
}

describe("CollectionsView", () => {
  it("shows one tab per game with model counts", () => {
    renderWithIntl(<CollectionsView />);
    const games = screen.getByRole("tablist", { name: "Games" });
    const tabs = within(games).getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Warhammer 40,0004",
      "Gundam Assemble1",
      "Halo: Flashpoint0",
    ]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });

  it("groups units under big faction headings, factions and units A→Z", () => {
    renderWithIntl(<CollectionsView />);
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["Orks", "Space Marines"]);
    expect(unitNames()).toEqual(["Boyz", "Repulsor Executioner", "Roboute Guilliman", "Techmarine"]);
  });

  it("lists factions as side tabs and filters to one faction", () => {
    renderWithIntl(<CollectionsView />);
    const factions = screen.getByRole("tablist", { name: "Factions" });
    expect(factions).toHaveAttribute("aria-orientation", "vertical");
    fireEvent.click(within(factions).getByRole("tab", { name: /Space Marines/ }));
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Space Marines",
    ]);
  });

  it("shows a decorative icon on every game and faction", () => {
    renderWithIntl(<CollectionsView />);
    const tabs = ["Games", "Factions"].flatMap((name) =>
      within(screen.getByRole("tablist", { name })).getAllByRole("tab"),
    );
    const headings = screen.getAllByRole("heading", { level: 2 });
    for (const element of [...tabs, ...headings]) {
      expect(element.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
    const marines = screen.getByRole("heading", { level: 2, name: "Space Marines" });
    expect(marines.querySelector("svg")).toHaveClass("lucide-shield");
    // "Orks" has no icon of its own yet.
    const orks = screen.getByRole("heading", { level: 2, name: "Orks" });
    expect(orks.querySelector("svg")).toHaveClass("lucide-flag");
  });

  it("searches by text", () => {
    renderWithIntl(<CollectionsView />);
    fireEvent.change(screen.getByLabelText("Search units"), { target: { value: "techm" } });
    expect(unitNames()).toEqual(["Techmarine"]);
    expect(screen.getByText("Showing 1 of 4 units")).toBeInTheDocument();
  });

  it("shows a clear-filters action when nothing matches", () => {
    renderWithIntl(<CollectionsView />);
    fireEvent.change(screen.getByLabelText("Search units"), { target: { value: "zzz" } });
    expect(screen.getByText("No units match the current search or filters.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(unitNames()).toHaveLength(4);
  });

  it("reverses the order with the direction button", () => {
    renderWithIntl(<CollectionsView />);
    fireEvent.click(screen.getByRole("button", { name: /Ascending/ }));
    expect(screen.getByRole("button", { name: /Descending/ })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Orks",
      "Space Marines",
    ]);
    const marines = screen.getByRole("region", { name: "Space Marines" });
    expect(unitNames(marines)).toEqual(["Techmarine", "Roboute Guilliman", "Repulsor Executioner"]);
  });

  it("explains how to fill an empty collection", () => {
    renderWithIntl(<CollectionsView />);
    fireEvent.click(screen.getByRole("tab", { name: /Halo: Flashpoint/ }));
    expect(screen.getByText(/game system to “Halo: Flashpoint”/)).toBeInTheDocument();
  });

  it("shows copies, points and state counts on each unit", () => {
    renderWithIntl(<CollectionsView />);
    const repulsor = screen.getByRole("heading", { level: 3, name: "Repulsor Executioner" }).closest("li")!;
    expect(within(repulsor).getByText("3 copies")).toBeInTheDocument();
    expect(within(repulsor).getByText("220 pts")).toBeInTheDocument();
    expect(within(repulsor).getByText("660 pts total")).toBeInTheDocument();
    expect(within(repulsor).getByText("Unbuilt 3")).toBeInTheDocument();
    expect(within(repulsor).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  });

  it("expands a unit with several copies to list each copy, and collapses it again", async () => {
    renderWithIntl(<CollectionsView />);
    const repulsor = screen.getByRole("heading", { level: 3, name: "Repulsor Executioner" }).closest("li")!;
    const toggle = within(repulsor).getByRole("button", { name: "3 copies" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(within(repulsor).queryByRole("list", { name: "Copies of Repulsor Executioner" })).toBeNull();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const list = within(repulsor).getByRole("list", { name: "Copies of Repulsor Executioner" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringMatching(/^Copy 1Added .*Unbuilt$/),
      expect.stringMatching(/^Copy 2Added .*Unbuilt$/),
      expect.stringMatching(/^Copy 3Added .*Unbuilt$/),
    ]);

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await waitFor(() =>
      expect(within(repulsor).queryByRole("list", { name: "Copies of Repulsor Executioner" })).toBeNull(),
    );
  });

  it("keeps a plain copies badge on units with a single copy", () => {
    renderWithIntl(<CollectionsView />);
    const guilliman = screen.getByRole("heading", { level: 3, name: "Roboute Guilliman" }).closest("li")!;
    expect(within(guilliman).getByText("1 copy")).toBeInTheDocument();
    expect(within(guilliman).queryByRole("button")).toBeNull();
  });

  it("shows an approximate points total in each faction heading", () => {
    renderWithIntl(<CollectionsView />);
    const marines = screen.getByRole("region", { name: "Space Marines" });
    // 3 × 220 + 2 × 55 + 1 × 340
    expect(within(marines).getByText("≈ 1,110 pts")).toBeInTheDocument();
  });

  describe("with the 40kdc points data", () => {
    beforeEach(() => {
      points.state = { resolver: fakeResolver, isLoading: false, isError: false };
    });

    it("prices cards from the dataset and says which edition", () => {
      renderWithIntl(<CollectionsView />);
      expect(screen.getByText(/11th edition base cost per unit from 40kdc-data/)).toBeInTheDocument();
      const repulsor = screen.getByRole("heading", { level: 3, name: "Repulsor Executioner" }).closest("li")!;
      expect(within(repulsor).getByText("260 pts")).toBeInTheDocument();
      expect(within(repulsor).getByText("780 pts total")).toBeInTheDocument();
      const boyz = screen.getByRole("heading", { level: 3, name: "Boyz" }).closest("li")!;
      expect(within(boyz).getByText("Datasheet: Boyz Mob")).toBeInTheDocument();
      // No match: keeps the model's own points, marked as manual.
      const guilliman = screen.getByRole("heading", { level: 3, name: "Roboute Guilliman" }).closest("li")!;
      expect(within(guilliman).getByText("340 pts")).toBeInTheDocument();
      expect(within(guilliman).getByText("manual")).toBeInTheDocument();
      const marines = screen.getByRole("region", { name: "Space Marines" });
      expect(within(marines).getByText("≈ 1,230 pts")).toBeInTheDocument();
    });

    it("does not price other games from the dataset", () => {
      renderWithIntl(<CollectionsView />);
      fireEvent.click(screen.getByRole("tab", { name: /Gundam Assemble/ }));
      expect(screen.queryByText(/40kdc-data/)).toBeNull();
      expect(screen.queryByText("No points data")).toBeNull();
    });

    it("shows each copy's points when a card is expanded", () => {
      renderWithIntl(<CollectionsView />);
      const techmarine = screen.getByRole("heading", { level: 3, name: "Techmarine" }).closest("li")!;
      expect(within(techmarine).getByText("110 pts total")).toBeInTheDocument();
      fireEvent.click(within(techmarine).getByRole("button", { name: "2 copies" }));
      const list = within(techmarine).getByRole("list", { name: "Copies of Techmarine" });
      expect(within(list).getAllByText("55 pts")).toHaveLength(2);
    });

    it("leaves finished copies out of the totals with the toggle", () => {
      data.instances.push(copy("r4", "r", "finished"));
      renderWithIntl(<CollectionsView />);
      const toggle = screen.getByRole("switch", { name: "Count finished copies in points" });
      expect(toggle).toHaveAttribute("aria-checked", "true");
      const marines = screen.getByRole("region", { name: "Space Marines" });
      expect(within(marines).getByText("≈ 1,490 pts")).toBeInTheDocument();

      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute("aria-checked", "false");
      // Guilliman (finished) and the finished Repulsor copy drop out.
      expect(within(marines).getByText("≈ 890 pts")).toBeInTheDocument();
      const repulsor = screen.getByRole("heading", { level: 3, name: "Repulsor Executioner" }).closest("li")!;
      expect(within(repulsor).getByText("780 pts total")).toBeInTheDocument();
      expect(within(repulsor).getByText("3 of 4 counted")).toBeInTheDocument();

      fireEvent.click(within(repulsor).getByRole("button", { name: "4 copies" }));
      const list = within(repulsor).getByRole("list", { name: "Copies of Repulsor Executioner" });
      const rows = within(list).getAllByRole("listitem");
      expect(rows.at(-1)).toHaveTextContent("260 pts (not counted)");
      expect(rows[0]).not.toHaveTextContent("not counted");
    });

    it("tells while the points data loads or when it fails", () => {
      points.state = { resolver: undefined, isLoading: true, isError: false };
      const { unmount } = renderWithIntl(<CollectionsView />);
      expect(screen.getByRole("status")).toHaveTextContent("Loading points data…");
      unmount();
      points.state = { resolver: undefined, isLoading: false, isError: true };
      renderWithIntl(<CollectionsView />);
      expect(screen.getByRole("status")).toHaveTextContent(/Could not load the points data/);
    });
  });
});
