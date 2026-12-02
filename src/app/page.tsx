import { env } from "@/config/env";
import { DEFAULT_LOCALE } from "@/config/locales";
import { defaultLocaleHome } from "@/config/paths";
import { DEFAULT_THEME } from "@/config/theme";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { fontVariables } from "./fonts";
import "./globals.css";

/**
 * Static exports have no middleware, so locale negotiation cannot happen on
 * the server. The site root instead ships a tiny HTML document that forwards
 * to the default locale with a meta refresh (works without JavaScript) and a
 * visible fallback link for assistive tech / blocked redirects. It is styled
 * and themed so night mode does not flash white on the way through.
 */
export default function RootRedirectPage() {
  const target = defaultLocaleHome(env.basePath);

  return (
    <html
      lang={DEFAULT_LOCALE}
      className={`${fontVariables} ${DEFAULT_THEME} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta httpEquiv="refresh" content={`0; url=${target}`} />
        <title>{env.appName}</title>
      </head>
      <body className="p-6">
        <ThemeProvider>
          <p>
            <a href={target} className="underline underline-offset-4">
              {env.appName}
            </a>
          </p>
        </ThemeProvider>
      </body>
    </html>
  );
}
