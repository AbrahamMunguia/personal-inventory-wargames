# Deploying to GitHub Pages

The app is fully client-side (all data lives in the browser's IndexedDB), so it
is built as a **Next.js static export** and served by GitHub Pages.

Expected URL for this repo: `https://<owner>.github.io/personal-inventory-wargames/`
→ forwards to `/personal-inventory-wargames/en/backlog/`.

## One-time setup (repo owner)

1. GitHub → **Settings → Pages → Build and deployment → Source: _GitHub
   Actions_**.
2. (Optional) **Settings → Secrets and variables → Actions → Variables** → add
   `ENABLE_40KDC_LOOKUP=true` only if you want the Warhammer 40k unit lookup on
   the public site. Read [../legal/copyright-review.md](../legal/copyright-review.md) first.
3. Merge to `main` (or run the workflow manually from the Actions tab).

## Workflows

| File | Trigger | What it does |
|------|---------|--------------|
| `.github/workflows/deploy-pages.yml` | push to `main`, manual | `npm ci` → lint → unit tests → `actions/configure-pages` → `next build` with `NEXT_PUBLIC_BASE_PATH` = Pages base path → upload `out/` → `actions/deploy-pages` |
| `.github/workflows/ci.yml` | pull requests | lint, typecheck, unit tests, and a build under `/<repo>` to catch links that ignore `basePath` |

Node version comes from `.nvmrc` (24). `package.json#engines` requires ≥ 20.9.

## How the static export is configured

`next.config.ts`:

- `output: "export"` → `next build` writes plain files to `out/`.
- `basePath` ← `NEXT_PUBLIC_BASE_PATH` (normalized by
  `src/config/base-path.ts`). Empty for local dev / custom domains.
- `trailingSlash: true` → `/en/backlog/index.html`, which Pages serves for
  `/en/backlog/`.
- `images.unoptimized: true` → the image optimizer needs a server.
- `turbopack.resolveAlias` → swaps the 40kdc dataset for a stub unless the
  lookup flag is on.

### Things that changed to make the export work

| Before | Why it broke | Now |
|--------|--------------|-----|
| `src/proxy.ts` (next-intl middleware) | Proxy/middleware is unsupported in static exports | Removed. Locale is always in the URL (`/en/...`). |
| No root page; `/` relied on middleware redirect | Nothing to serve at `/` | `src/app/page.tsx` emits a `<meta http-equiv="refresh">` to `/<base>/en/` plus a fallback link. `src/app/layout.tsx` is a pass-through. |
| `/[locale]/` used `redirect()` | In an export it becomes an RSC payload that only redirects after hydration, without basePath awareness | Meta refresh + link to `/<base>/<locale>/backlog/`. |
| Server pages without `setRequestLocale` | next-intl would fall back to `headers()` (dynamic) | Every server page calls `setRequestLocale(locale)` (via `use(params)`). |
| `process.env[name]` in `src/config/env.ts` | Dynamic lookups are **not** inlined by Next — the client always saw defaults | Each variable is read with a literal `process.env.NEXT_PUBLIC_*` and parsed by `buildEnv()`. |
| No custom 404 | Pages would show its own 404 | `src/app/not-found.tsx` → `out/404.html`, linking back to the app. |

`/`, `404.html` and the locale pages are separate documents: each sets up the
day/night theme itself (see
[../features/app-shell-i18n-a11y.md](../features/app-shell-i18n-a11y.md)).

## Build & check locally

```bash
NEXT_PUBLIC_BASE_PATH=/personal-inventory-wargames npm run build
```

Then serve `out/` under the same sub-path, e.g.:

```bash
mkdir -p /tmp/pages && rm -rf /tmp/pages/personal-inventory-wargames && cp -R out /tmp/pages/personal-inventory-wargames && npx serve@14 /tmp/pages
```

and open `http://localhost:3000/personal-inventory-wargames/`.

For a root-served preview just run `npm run build && npx serve@14 out`.

## Limitations of a static host

- Only locales listed in `src/config/locales.ts` are generated; there is no
  `Accept-Language` negotiation (the root always goes to the default locale).
- No server: no API routes, no server actions, no on-demand rendering. A real
  AI provider would have to be called from the browser (or a separate backend).
- Data is per-browser; clearing site data deletes the user's inventory.
- `NEXT_PUBLIC_*` values are baked in at build time — change → rebuild.
