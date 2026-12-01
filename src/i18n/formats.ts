import type { Formats } from "next-intl";

/**
 * Named formats used with `useFormatter()`, e.g.
 * `format.dateTime(date, "medium")`. Shared by the request config (which the
 * server NextIntlClientProvider forwards to client components) and tests.
 */
export const formats = {
  dateTime: {
    medium: { dateStyle: "medium" },
  },
} satisfies Formats;
