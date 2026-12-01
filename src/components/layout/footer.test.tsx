import { describe, it, expect, vi, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "@/test/render-with-intl";
import { buildEnv } from "@/config/env";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const envMock = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/config/env")>();
  return {
    ...actual,
    get env() {
      return envMock.value;
    },
  };
});

async function renderFooter(flag: string | undefined) {
  envMock.value = buildEnv({ NEXT_PUBLIC_ENABLE_40KDC_LOOKUP: flag });
  const { Footer } = await import("./footer");
  renderWithIntl(<Footer />);
}

afterEach(() => {
  vi.resetModules();
});

describe("Footer", () => {
  it("links to the credits page", async () => {
    await renderFooter(undefined);
    expect(screen.getByRole("link", { name: "Credits & legal" })).toHaveAttribute(
      "href",
      "/about",
    );
  });

  it("hides the 40kdc credit when the dataset is not bundled", async () => {
    await renderFooter(undefined);
    expect(screen.queryByText("Powered by 40kdc-data")).not.toBeInTheDocument();
  });

  it("shows the licence-required credit and link when the dataset is enabled", async () => {
    await renderFooter("true");
    const link = screen.getByRole("link", { name: "Powered by 40kdc-data" });
    expect(link).toHaveAttribute("href", "https://40kdc.alpacasoft.dev");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
