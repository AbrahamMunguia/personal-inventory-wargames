import { env } from "@/config/env";
import { DEFAULT_LOCALE } from "@/config/locales";
import { defaultLocaleHome } from "@/config/paths";

/**
 * Static exports have no middleware, so locale negotiation cannot happen on
 * the server. The site root instead ships a tiny HTML document that forwards
 * to the default locale with a meta refresh (works without JavaScript) and a
 * visible fallback link for assistive tech / blocked redirects.
 */
export default function RootRedirectPage() {
  const target = defaultLocaleHome(env.basePath);

  return (
    <html lang={DEFAULT_LOCALE}>
      <head>
        <meta httpEquiv="refresh" content={`0; url=${target}`} />
        <title>{env.appName}</title>
      </head>
      <body>
        <p>
          <a href={target}>{env.appName}</a>
        </p>
      </body>
    </html>
  );
}
