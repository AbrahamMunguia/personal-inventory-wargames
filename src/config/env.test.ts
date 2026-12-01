import { describe, it, expect } from "vitest";
import { buildEnv, parseList, parsePositiveNumber } from "./env";

describe("buildEnv", () => {
  it("falls back to safe defaults when nothing is set", () => {
    const env = buildEnv({});
    expect(env).toEqual({
      appName: "Backlog Bench",
      basePath: "",
      maxImageSizeMb: 50,
      allowedImageMimeTypes: ["image/png", "image/jpeg"],
      aiProvider: "mock",
      enable40kdcLookup: false,
      fortyKdcAttributionUrl: "https://40kdc.alpacasoft.dev",
      fortyKdcSourceUrl: "https://github.com/wn-mitch/40kdc-data",
    });
  });

  it("reads explicit values", () => {
    const env = buildEnv({
      NEXT_PUBLIC_APP_NAME: "My Bench",
      NEXT_PUBLIC_BASE_PATH: "repo/",
      NEXT_PUBLIC_MAX_IMAGE_SIZE_MB: "10",
      NEXT_PUBLIC_ALLOWED_IMAGE_MIME_TYPES: "image/png",
      NEXT_PUBLIC_AI_PROVIDER: "other",
      NEXT_PUBLIC_ENABLE_40KDC_LOOKUP: "true",
    });
    expect(env.appName).toBe("My Bench");
    expect(env.basePath).toBe("/repo");
    expect(env.maxImageSizeMb).toBe(10);
    expect(env.allowedImageMimeTypes).toEqual(["image/png"]);
    expect(env.aiProvider).toBe("other");
    expect(env.enable40kdcLookup).toBe(true);
  });

  it("treats blank strings as unset", () => {
    const env = buildEnv({ NEXT_PUBLIC_APP_NAME: "   ", NEXT_PUBLIC_AI_PROVIDER: "" });
    expect(env.appName).toBe("Backlog Bench");
    expect(env.aiProvider).toBe("mock");
  });

  it.each(["1", "yes", "TRUE", " true", "on"])(
    "keeps the 40kdc lookup off unless the flag is exactly \"true\" (%j)",
    (value) => {
      expect(buildEnv({ NEXT_PUBLIC_ENABLE_40KDC_LOOKUP: value }).enable40kdcLookup).toBe(false);
    },
  );
});

describe("parseList", () => {
  it("splits, trims and drops empty entries", () => {
    expect(parseList(" a, b ,,c ")).toEqual(["a", "b", "c"]);
  });
});

describe("parsePositiveNumber", () => {
  it.each([
    [undefined, 50],
    ["", 50],
    ["abc", 50],
    ["0", 50],
    ["-3", 50],
    ["12.5", 12.5],
  ])("parses %j as %j", (input, expected) => {
    expect(parsePositiveNumber(input, 50)).toBe(expected);
  });
});
