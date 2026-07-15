import { describe, it, expect } from "vitest";
import { validateImageFile } from "./validate-image";
import { maxImageSizeBytes } from "@/config/env";

function fileOfSize(bytes: number, type: string): File {
  return new File([new Uint8Array(bytes)], "photo", { type });
}

describe("validateImageFile", () => {
  it("accepts a small PNG", () => {
    expect(validateImageFile(fileOfSize(10, "image/png"))).toEqual({ ok: true });
  });

  it("accepts a small JPG", () => {
    expect(validateImageFile(fileOfSize(10, "image/jpeg"))).toEqual({ ok: true });
  });

  it("rejects disallowed mime types", () => {
    expect(validateImageFile(fileOfSize(10, "image/gif"))).toEqual({
      ok: false,
      reason: "invalid-type",
    });
  });

  it("rejects files over the configured size limit", () => {
    expect(
      validateImageFile(fileOfSize(maxImageSizeBytes + 1, "image/png")),
    ).toEqual({ ok: false, reason: "too-large" });
  });
});
