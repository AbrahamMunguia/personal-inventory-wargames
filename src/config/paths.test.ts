import { describe, it, expect } from "vitest";
import { defaultLocaleHome, withBasePath } from "./paths";
import { DEFAULT_LOCALE } from "./locales";

describe("withBasePath", () => {
  it("prefixes the base path", () => {
    expect(withBasePath("/repo", "/en/backlog/")).toBe("/repo/en/backlog/");
  });

  it("adds a missing leading slash to the path", () => {
    expect(withBasePath("/repo", "en/")).toBe("/repo/en/");
  });

  it("returns the bare path when served from the domain root", () => {
    expect(withBasePath("", "/en/")).toBe("/en/");
  });
});

describe("defaultLocaleHome", () => {
  it("points at the default locale with a trailing slash", () => {
    expect(defaultLocaleHome("/repo")).toBe(`/repo/${DEFAULT_LOCALE}/`);
    expect(defaultLocaleHome("")).toBe(`/${DEFAULT_LOCALE}/`);
  });
});
