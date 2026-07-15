function requireEnv(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.length > 0 ? value : fallback;
}

function parseList(value: string): string[] {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export const env = {
  appName: requireEnv("NEXT_PUBLIC_APP_NAME", "Backlog Bench"),
  maxImageSizeMb: Number(requireEnv("NEXT_PUBLIC_MAX_IMAGE_SIZE_MB", "50")),
  allowedImageMimeTypes: parseList(
    requireEnv(
      "NEXT_PUBLIC_ALLOWED_IMAGE_MIME_TYPES",
      "image/png,image/jpeg",
    ),
  ),
  aiProvider: requireEnv("NEXT_PUBLIC_AI_PROVIDER", "mock"),
  fortyKdcAttributionUrl: requireEnv(
    "NEXT_PUBLIC_40KDC_ATTRIBUTION_URL",
    "https://40kdc.alpacasoft.dev",
  ),
} as const;

export const maxImageSizeBytes = env.maxImageSizeMb * 1024 * 1024;
