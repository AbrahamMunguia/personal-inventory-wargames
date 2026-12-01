/**
 * Normalizes a user-supplied base path into the shape Next.js expects:
 * either "" (served from the domain root) or "/segment[/segment...]" with a
 * leading slash and no trailing slash.
 *
 * Kept dependency-free so next.config.ts can import it.
 */
export function normalizeBasePath(raw: string | undefined | null): string {
  const trimmed = (raw ?? "").trim();
  if (trimmed === "" || trimmed === "/") return "";
  const segments = trimmed.split("/").filter(Boolean);
  return segments.length === 0 ? "" : `/${segments.join("/")}`;
}
