import { describe, it, expect } from "vitest";
import { normalizeBasePath } from "./base-path";

describe("normalizeBasePath", () => {
  it.each([
    [undefined, ""],
    [null, ""],
    ["", ""],
    ["   ", ""],
    ["/", ""],
    ["//", ""],
  ])("treats %j as the domain root", (input, expected) => {
    expect(normalizeBasePath(input)).toBe(expected);
  });

  it.each([
    ["personal-inventory-wargames", "/personal-inventory-wargames"],
    ["/personal-inventory-wargames", "/personal-inventory-wargames"],
    ["/personal-inventory-wargames/", "/personal-inventory-wargames"],
    [" /a//b/ ", "/a/b"],
  ])("normalizes %j to %j", (input, expected) => {
    expect(normalizeBasePath(input)).toBe(expected);
  });
});
