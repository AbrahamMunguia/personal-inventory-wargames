import { DEFAULT_LOCALE } from "./locales";

/**
 * Builds an absolute href that includes the deploy base path. Use it only for
 * places Next.js cannot prefix on its own (plain <a>, <meta http-equiv>).
 * <Link> from next/link or @/i18n/navigation already applies basePath.
 */
export function withBasePath(basePath: string, path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${basePath}${normalizedPath}`;
}

/** Entry URL of the app: the default locale's home, with a trailing slash. */
export function defaultLocaleHome(basePath: string): string {
  return withBasePath(basePath, `/${DEFAULT_LOCALE}/`);
}
