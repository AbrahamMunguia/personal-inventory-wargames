"use client";

import type { ReactNode } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { DEFAULT_THEME, THEMES, THEME_STORAGE_KEY } from "@/config/theme";

/**
 * next-themes renders an inline <script> that sets the theme class before the
 * first paint. It must be executable in the exported HTML, but React 19 warns
 * when a client render produces an executable script, so on the client it is
 * marked inert (the script has already run by then).
 */
const scriptProps =
  typeof window === "undefined" ? undefined : { type: "application/json" };

/**
 * Put inside the <body> of every styled document, and give its <html> the
 * DEFAULT_THEME class plus `suppressHydrationWarning` (the script may change
 * the class before React hydrates).
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      themes={[...THEMES]}
      defaultTheme={DEFAULT_THEME}
      enableSystem={false}
      storageKey={THEME_STORAGE_KEY}
      disableTransitionOnChange
      scriptProps={scriptProps}
    >
      {children}
    </NextThemesProvider>
  );
}
