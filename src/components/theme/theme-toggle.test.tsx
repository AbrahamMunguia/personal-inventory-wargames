import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import messages from "@/messages/en.json";
import { renderWithIntl } from "@/test/render-with-intl";
import { THEME_STORAGE_KEY } from "@/config/theme";
import { ThemeProvider } from "./theme-provider";
import { ThemeToggle } from "./theme-toggle";

const ui = (
  <ThemeProvider>
    <ThemeToggle />
  </ThemeProvider>
);

const html = document.documentElement;
const toggle = () => screen.getByRole("button", { name: "Night mode" });

beforeEach(() => {
  localStorage.clear();
  html.className = "";
  html.removeAttribute("style");
  // jsdom has no matchMedia. Report a light OS: it must make no difference.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addListener: () => {},
    removeListener: () => {},
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ThemeToggle", () => {
  it("starts in night mode on a first visit, even with a light OS", () => {
    renderWithIntl(ui);
    expect(toggle()).toHaveAttribute("aria-pressed", "true");
    expect(html).toHaveClass("dark");
    expect(html.style.colorScheme).toBe("dark");
  });

  it("switches to day mode and back, saving the choice", async () => {
    const user = userEvent.setup();
    renderWithIntl(ui);

    await user.click(toggle());
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    expect(html).toHaveClass("light");
    expect(html).not.toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");

    await user.click(toggle());
    expect(toggle()).toHaveAttribute("aria-pressed", "true");
    expect(html).toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("restores a saved day-mode choice", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    renderWithIntl(ui);
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    expect(html).toHaveClass("light");
    expect(html).not.toHaveClass("dark");
  });

  it("works from the keyboard", async () => {
    const user = userEvent.setup();
    renderWithIntl(ui);

    await user.tab();
    expect(toggle()).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    await user.keyboard(" ");
    expect(toggle()).toHaveAttribute("aria-pressed", "true");
  });
});

describe("static export", () => {
  const tree = (
    <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
      {ui}
    </NextIntlClientProvider>
  );

  /** The exported markup: rendered while nothing is saved yet. */
  function exportMarkup() {
    const container = document.createElement("div");
    container.innerHTML = renderToString(tree);
    document.body.append(container);
    return container;
  }

  /** What the browser does with the inline script while parsing the page. */
  function runInlineScript(container: HTMLElement) {
    const script = container.querySelector("script");
    expect(script).not.toBeNull();
    new Function(script!.textContent!)();
  }

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it.each([
    [null, "dark"],
    ["dark", "dark"],
    ["light", "light"],
  ])("applies the theme before hydration (saved: %s)", (saved, expected) => {
    // The class the layouts put on the exported <html>.
    html.className = "dark";
    const container = exportMarkup();
    if (saved) localStorage.setItem(THEME_STORAGE_KEY, saved);

    runInlineScript(container);

    expect(html.className).toBe(expected);
  });

  it("hydrates a saved day-mode choice without mismatches", async () => {
    const container = exportMarkup();
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    runInlineScript(container);
    const consoleError = vi.spyOn(console, "error");
    const onRecoverableError = vi.fn();

    const root = await act(async () =>
      hydrateRoot(container, tree, { onRecoverableError }),
    );

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    expect(html).toHaveClass("light");
    act(() => root.unmount());
  });
});
