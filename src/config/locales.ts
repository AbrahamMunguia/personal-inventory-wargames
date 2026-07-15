/**
 * Config map for supported locales. Add an entry (and a matching
 * src/messages/<locale>.json) to light up a new language - next-intl's
 * [locale] segment routing and the rest of the app pick it up automatically.
 */
export const SUPPORTED_LOCALES = ["en"] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: AppLocale = "en";

const RTL_LOCALES: readonly AppLocale[] = [];

export function isRtlLocale(locale: string): boolean {
  return (RTL_LOCALES as readonly string[]).includes(locale);
}
