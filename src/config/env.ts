import { normalizeBasePath } from "./base-path";

/**
 * Raw NEXT_PUBLIC_* values.
 *
 * IMPORTANT: each variable must be read with a literal `process.env.NAME`
 * expression. Next.js only inlines NEXT_PUBLIC_* values into the client
 * bundle when it can see the full name at build time - a dynamic lookup such
 * as `process.env[name]` silently resolves to `undefined` in the browser,
 * which is especially visible in a static export (GitHub Pages).
 */
export interface RawEnv {
  NEXT_PUBLIC_APP_NAME?: string;
  NEXT_PUBLIC_BASE_PATH?: string;
  NEXT_PUBLIC_MAX_IMAGE_SIZE_MB?: string;
  NEXT_PUBLIC_ALLOWED_IMAGE_MIME_TYPES?: string;
  NEXT_PUBLIC_AI_PROVIDER?: string;
  NEXT_PUBLIC_ENABLE_40KDC_LOOKUP?: string;
  NEXT_PUBLIC_40KDC_ATTRIBUTION_URL?: string;
  NEXT_PUBLIC_40KDC_SOURCE_URL?: string;
}

const rawEnv: RawEnv = {
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
  NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH,
  NEXT_PUBLIC_MAX_IMAGE_SIZE_MB: process.env.NEXT_PUBLIC_MAX_IMAGE_SIZE_MB,
  NEXT_PUBLIC_ALLOWED_IMAGE_MIME_TYPES:
    process.env.NEXT_PUBLIC_ALLOWED_IMAGE_MIME_TYPES,
  NEXT_PUBLIC_AI_PROVIDER: process.env.NEXT_PUBLIC_AI_PROVIDER,
  NEXT_PUBLIC_ENABLE_40KDC_LOOKUP: process.env.NEXT_PUBLIC_ENABLE_40KDC_LOOKUP,
  NEXT_PUBLIC_40KDC_ATTRIBUTION_URL:
    process.env.NEXT_PUBLIC_40KDC_ATTRIBUTION_URL,
  NEXT_PUBLIC_40KDC_SOURCE_URL: process.env.NEXT_PUBLIC_40KDC_SOURCE_URL,
};

function withFallback(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

export function parseList(value: string): string[] {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function parsePositiveNumber(
  value: string | undefined,
  fallback: number,
): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function buildEnv(source: RawEnv) {
  return {
    appName: withFallback(source.NEXT_PUBLIC_APP_NAME, "Backlog Bench"),
    basePath: normalizeBasePath(source.NEXT_PUBLIC_BASE_PATH),
    maxImageSizeMb: parsePositiveNumber(
      source.NEXT_PUBLIC_MAX_IMAGE_SIZE_MB,
      50,
    ),
    allowedImageMimeTypes: parseList(
      withFallback(
        source.NEXT_PUBLIC_ALLOWED_IMAGE_MIME_TYPES,
        "image/png,image/jpeg",
      ),
    ),
    aiProvider: withFallback(source.NEXT_PUBLIC_AI_PROVIDER, "mock"),
    /**
     * Opt-in switch for the Warhammer 40,000 unit lookup backed by
     * @alpaca-software/40kdc-data. Off by default so the public build does
     * not ship third-party game data unless the owner decides to. Only the
     * exact string "true" enables it - the same literal check that
     * src/lib/wargaming/unit-lookup.ts uses to tree-shake the dataset.
     */
    enable40kdcLookup: source.NEXT_PUBLIC_ENABLE_40KDC_LOOKUP === "true",
    fortyKdcAttributionUrl: withFallback(
      source.NEXT_PUBLIC_40KDC_ATTRIBUTION_URL,
      "https://40kdc.alpacasoft.dev",
    ),
    /** CC BY 4.0 attribution link for the embedded enrichment data. */
    fortyKdcSourceUrl: withFallback(
      source.NEXT_PUBLIC_40KDC_SOURCE_URL,
      "https://github.com/wn-mitch/40kdc-data",
    ),
  } as const;
}

export type AppEnv = ReturnType<typeof buildEnv>;

export const env: AppEnv = buildEnv(rawEnv);

export const maxImageSizeBytes = env.maxImageSizeMb * 1024 * 1024;
