# Configuration

No values are hard-coded in components: runtime settings come from
`NEXT_PUBLIC_*` env vars (parsed in `src/config/env.ts`) and domain lists from
config maps in `src/config/`.

## Environment variables

Copy `.env.example` → `.env.local`. All are public and inlined at **build
time**.

| Variable | Default | Used by |
|----------|---------|---------|
| `NEXT_PUBLIC_APP_NAME` | `Backlog Bench` | page `<title>`, redirect/404 pages |
| `NEXT_PUBLIC_BASE_PATH` | `""` | `next.config.ts` `basePath`, redirect links. Set by the Pages workflow. |
| `NEXT_PUBLIC_MAX_IMAGE_SIZE_MB` | `50` | evidence photo limit (invalid/≤0 → default) |
| `NEXT_PUBLIC_ALLOWED_IMAGE_MIME_TYPES` | `image/png,image/jpeg` | evidence photo types |
| `NEXT_PUBLIC_AI_PROVIDER` | `mock` | Grading analytics provider id |
| `NEXT_PUBLIC_ENABLE_40KDC_LOOKUP` | `false` | 40kdc unit lookup, My collections dataset points + dataset bundling (exact `"true"` only) |
| `NEXT_PUBLIC_40KDC_ATTRIBUTION_URL` | `https://40kdc.alpacasoft.dev` | licence credit link |
| `NEXT_PUBLIC_40KDC_SOURCE_URL` | `https://github.com/wn-mitch/40kdc-data` | CC BY source link |

**Rule:** read each variable with a literal `process.env.NEXT_PUBLIC_NAME`
(see `rawEnv` in `env.ts`). `process.env[name]` is not inlined by Next.js and
silently yields `undefined` in the browser — this was a real bug before the
GitHub Pages work.

## Data file

`src/data/inventory.json` — the owner's collection (`faction` / `unit` /
`quantity` entries typed by `InventoryEntry` in
`src/lib/seed/inventory-entry.ts`), preloaded into IndexedDB on start. Format and rules: [features/inventory-file.md](features/inventory-file.md).

## Config maps

| File | Contents |
|------|----------|
| `src/config/theme.ts` | themes, default (`dark`), localStorage key of the saved choice |
| `src/config/locales.ts` | `SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, RTL list |
| `src/config/collections.ts` | My collections tabs: label, canonical game system, aliases, icon |
| `src/config/faction-icons.ts` | faction → icon per collection, plus fallbacks |
| `src/config/categories.ts` | category ids, message keys, icons, display order |
| `src/config/states.ts` | state order, message keys, `nextStates()` |
| `src/config/scales.ts` | common scale ratios + `custom` sentinel |
| `src/config/base-path.ts`, `paths.ts` | basePath normalization / link helpers |
| `src/i18n/formats.ts` | named date/number formats for `useFormatter()` |
