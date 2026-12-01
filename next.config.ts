import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { normalizeBasePath } from "./src/config/base-path";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * The app is 100% client-side (IndexedDB), so it ships as a static export
 * that any static host can serve - GitHub Pages in particular.
 *
 * NEXT_PUBLIC_BASE_PATH is the sub-path the site is served from, e.g.
 * "/personal-inventory-wargames" for a GitHub Pages project site. Leave it
 * empty for local dev or a custom domain. The deploy workflow fills it from
 * actions/configure-pages.
 */
const basePath = normalizeBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

/**
 * The Warhammer 40,000 unit lookup is opt-in (see docs/legal). When it is
 * off, swap the dataset package for a tiny stub so the build output contains
 * no third-party game data at all.
 */
const fortyKdcLookupEnabled =
  process.env.NEXT_PUBLIC_ENABLE_40KDC_LOOKUP === "true";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  // GitHub Pages serves /foo/ as /foo/index.html, so emit folder-style routes.
  trailingSlash: true,
  // The default image optimizer needs a server; not available on Pages.
  images: { unoptimized: true },
  turbopack: {
    resolveAlias: fortyKdcLookupEnabled
      ? {}
      : {
          "@alpaca-software/40kdc-data":
            "./src/lib/wargaming/40kdc-data.stub.ts",
        },
  },
};

export default withNextIntl(nextConfig);
