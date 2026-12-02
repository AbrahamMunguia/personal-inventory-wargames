import { env } from "@/config/env";
import { DEFAULT_LOCALE } from "@/config/locales";
import { defaultLocaleHome } from "@/config/paths";
import { DEFAULT_THEME } from "@/config/theme";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { fontVariables } from "./fonts";
import "./globals.css";

/**
 * Global 404. A static export writes it to out/404.html, which GitHub Pages
 * serves for any unknown path. It renders outside the [locale] tree (no
 * next-intl provider), so copy is kept minimal and in the default locale.
 */
export default function GlobalNotFound() {
  return (
    <html
      lang={DEFAULT_LOCALE}
      className={`${fontVariables} ${DEFAULT_THEME} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <title>{`404 · ${env.appName}`}</title>
      </head>
      <body className="flex min-h-screen items-center justify-center p-6">
        <ThemeProvider>
          <main className="flex flex-col items-center gap-3 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">404</h1>
            <p className="text-muted-foreground">This page could not be found.</p>
            <a
              href={defaultLocaleHome(env.basePath)}
              className="underline underline-offset-4"
            >
              {env.appName}
            </a>
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
