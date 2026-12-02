/**
 * jsdom does not resolve CSS custom properties and next/font only runs inside
 * the Next compiler, so these guards read the sources. A broken link in the
 * chain does not fail the build: the page silently falls back to the browser's
 * default serif.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const APP_DIR = path.join(process.cwd(), "src/app");
const read = (file: string) => readFileSync(path.join(APP_DIR, file), "utf8");

/** CSS variables that next/font defines, e.g. "--font-geist-sans". */
const loadedVariables = [
  ...read("fonts.ts").matchAll(/variable:\s*"(--[\w-]+)"/g),
].map((match) => match[1]);

/** `--font-sans: var(--x);` style tokens from the theme. */
const tokens = new Map(
  [...read("globals.css").matchAll(/(--font-[\w-]+):\s*var\((--[\w-]+)\)/g)].map(
    (match) => [match[1], match[2]],
  ),
);

/** Follows var() references; stops on a cycle or an unknown name. */
function resolve(name: string): string {
  const seen = new Set<string>();
  while (tokens.has(name) && !seen.has(name)) {
    seen.add(name);
    name = tokens.get(name)!;
  }
  return name;
}

describe("font setup", () => {
  it.each([
    ["--font-sans", "--font-geist-sans"],
    ["--font-heading", "--font-geist-sans"],
    ["--font-mono", "--font-geist-mono"],
  ])("resolves %s to the loaded font %s", (token, variable) => {
    expect(loadedVariables).toContain(variable);
    expect(resolve(token)).toBe(variable);
  });

  it("defines the font variables on every styled <html> document", () => {
    const documents = readdirSync(APP_DIR, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".tsx"))
      .filter((file) => /import ".*globals\.css"/.test(read(file)));

    expect(documents.length).toBeGreaterThan(0);
    for (const file of documents) {
      expect(read(file), file).toMatch(/<html[^>]*\$\{fontVariables\}/);
    }
  });
});
