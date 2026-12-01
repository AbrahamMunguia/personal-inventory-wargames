import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "@/test/render-with-intl";
import { Nav } from "./nav";

const pathname = vi.hoisted(() => ({ value: "/workflow" }));

vi.mock("@/i18n/navigation", () => ({
  usePathname: () => pathname.value,
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("Nav", () => {
  it("renders a labelled landmark with all modules", () => {
    renderWithIntl(<Nav />);
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    expect(nav).toBeInTheDocument();
    for (const name of ["My collections", "Backlog", "Workflow", "Gallery", "Grading"]) {
      expect(screen.getByRole("link", { name })).toBeInTheDocument();
    }
  });

  it("marks only the current module with aria-current", () => {
    pathname.value = "/workflow";
    renderWithIntl(<Nav />);
    expect(screen.getByRole("link", { name: "Workflow" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Backlog" })).not.toHaveAttribute("aria-current");
  });
});
