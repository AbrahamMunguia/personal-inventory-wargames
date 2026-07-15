import { env, maxImageSizeBytes } from "@/config/env";

export type ImageValidationResult =
  | { ok: true }
  | { ok: false; reason: "invalid-type" | "too-large" };

export function validateImageFile(file: File): ImageValidationResult {
  if (!env.allowedImageMimeTypes.includes(file.type)) {
    return { ok: false, reason: "invalid-type" };
  }
  if (file.size > maxImageSizeBytes) {
    return { ok: false, reason: "too-large" };
  }
  return { ok: true };
}
