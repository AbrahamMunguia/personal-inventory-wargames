/**
 * The static export has one <html> per kind of document (locale pages, root
 * redirect, 404). Each needs the same setup or it renders light, or flashes.
 * Layouts only run inside the Next compiler, so these guards read the sources.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const APP_DIR = path.join(process.cwd(), "src/app");
const read = (file: string) => readFileSync(path.join(APP_DIR, file), "utf8");

const documents = readdirSync(APP_DIR, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".tsx"))
  .filter((file) => /<html[\s>]/.test(read(file).replace(/\/\*[\s\S]*?\*\//g, "")));

describe("theme setup", () => {
  it("finds the locale layout, the root redirect and the 404", () => {
    expect(documents.sort()).toEqual([
      path.join("[locale]", "layout.tsx"),
      "not-found.tsx",
      "page.tsx",
    ]);
  });

  it.each(documents)("themes the <html> document in %s", (file) => {
    const source = read(file);
    expect(source).toMatch(/import ".*globals\.css"/);
    expect(source).toMatch(/<html[^>]*\$\{DEFAULT_THEME\}[^>]*suppressHydrationWarning/);
    expect(source).toContain("<ThemeProvider>");
  });

  it.each([
    [":root", "light"],
    [".dark", "dark"],
  ])("tells the browser that %s is a %s color scheme", (selector, scheme) => {
    const css = read("globals.css");
    const start = css.indexOf(`\n${selector} {`);
    expect(start).toBeGreaterThan(-1);
    const block = css.slice(start, css.indexOf("}", start));
    expect(block).toContain(`color-scheme: ${scheme};`);
  });
});
