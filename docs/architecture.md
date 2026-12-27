# Architecture

## Stack

| Concern | Choice |
|---------|--------|
| Framework | Next.js 16 (App Router, Turbopack), static export |
| UI | React 19, shadcn/ui on `@base-ui/react`, Tailwind CSS 4, lucide icons |
| Theme | next-themes (night by default, saved in localStorage) |
| i18n | next-intl 4, `[locale]` segment, messages in `src/messages/<locale>.json` |
| Forms / validation | react-hook-form + zod 4 |
| Data | IndexedDB via `idb`, wrapped by a repository; TanStack Query for caching |
| Drag & drop | @dnd-kit (pointer + keyboard sensors) |
| Tests | Vitest 4 + jsdom + React Testing Library + fake-indexeddb |

> Next.js 16 differs from older versions (e.g. `middleware` → `proxy`,
> async `params`). Read `node_modules/next/dist/docs/` before changing
> framework-level code — see `AGENTS.md`.

## Directory map

```
src/
  app/
    layout.tsx            pass-through root layout (no <html>)
    page.tsx              "/" → meta refresh to /<base>/<defaultLocale>/
    not-found.tsx         global 404 → out/404.html
    icon.svg              app icon (original)
    globals.css           Tailwind + shadcn theme tokens (:root day, .dark night)
    fonts.ts              Geist / Geist Mono (next/font); its fontVariables
                          class goes on every styled <html>
    [locale]/
      layout.tsx          <html>, providers (intl, direction, query), AppShell
      page.tsx            /<locale>/ → meta refresh to backlog
      collections/ backlog/ workflow/ gallery/ grading/ about/   one route per module
  components/
    layout/               AppShell, Nav, Footer
    theme/                ThemeProvider, ThemeToggle (day / night)
    collections/          My collections: game tabs, toolbar, faction side tabs, unit cards
    models/               ModelForm (+ category-fields/*), cards, ImageUpload
    workflow/             WorkflowBoard (kanban)
    gallery/              GalleryGrid
    grading/              GradingPanel, AiAnalysisResult
    ui/                   generated shadcn primitives (do not hand-edit lightly)
  config/                 config maps + env parsing (no hard-coded values elsewhere)
    env.ts                NEXT_PUBLIC_* → typed `env` object (buildEnv)
    base-path.ts paths.ts basePath helpers
    categories.ts states.ts scales.ts locales.ts collections.ts faction-icons.ts
    fortykdc.ts           40kdc datasheet matching aliases (My collections points)
    theme.ts              themes, default theme, storage key
  i18n/                   next-intl routing, request config, typed navigation
  lib/
    domain/               types, zod schemas, spec-summary
    db/                   IndexedDB schema/client + ModelRepository
    query/                TanStack Query hooks (only place UI touches the repo)
    ai/                   AiAnalysisProvider seam + local mock provider
    images/               evidence image validation
    wargaming/            optional 40kdc unit lookup, collection points + build stub
    seed/                 inventory.json parsing, preload (seeder) and export
    collections/          My collections view model (match, filter, sort, group)
    legal/                compliance tests (no runtime code)
  data/inventory.json     the owner's collection, preloaded on start
  messages/en.json        all UI copy
  test/                   Vitest setup + renderWithIntl helper
```

## Data model (`src/lib/domain/types.ts`)

- **ModelDefinition** — "what the box is". `id`, `name`, optional `brand`,
  and a discriminated union on `category`:
  - `scale` → `scale.scaleRatio` (e.g. `1:35`, or a custom ratio)
  - `wargaming` → `wargaming.{faction, points, squadSize, system, externalUnit*}`
    (a squad is one definition — packaged as boxed)
  - `freestyle` → optional `freestyle.technique` (3D printed, sculpted…)
- **ModelInstance** — "one physical copy you are tracking". Many per
  definition, each with its own `state` (`unbuilt | building | painting | finished`),
  timestamps (`startedAt`, `finishedAt`), optional `description` (user notes,
  ≤ 4000 chars), `evidenceImage` (only when finished) and `aiAnalysis`.
- **Images** are stored as Blobs in a separate `images` object store keyed by
  `evidenceImage.blobKey`.

IndexedDB: database `backlog-bench`, **version 3**, stores `modelDefinitions`
(index `by-category`), `modelInstances` (indexes `by-definition`, `by-state`),
`images`, and `seedLog` (added in v2; v3 renamed the states,
`backlog` → `unbuilt` and `ongoing` → `painting`; keyed by inventory item key — see
[features/inventory-file.md](features/inventory-file.md)). For schema changes
bump `DB_VERSION` and add an `if (oldVersion < N)` block to `upgrade()` in
`src/lib/db/client.ts` — never edit earlier blocks.

## Rules enforced by the repository (`src/lib/db/repository.ts`)

- All inputs are validated with zod schemas before writing.
- New instances start as `unbuilt` (default), `building` or `painting` — never
  `finished`.
- Moving to `building` or `painting` sets `startedAt` once; moving to `finished` sets
  `finishedAt`.
- A definition cannot be deleted while it has instances.
- Evidence images: only for `finished` instances, PNG/JPEG only, ≤ configured
  MB; replacing an image deletes the old blob.

## Extension seams

- **Storage** — `ModelRepository` interface; swap IndexedDB for an API client
  without touching UI (hooks in `src/lib/query/hooks.ts` are the only callers).
- **AI analytics** — implement `AiAnalysisProvider`
  (`src/lib/ai/provider.ts`), register it in `src/lib/ai/get-provider.ts`, set
  `NEXT_PUBLIC_AI_PROVIDER`. Remember a static host has no server for secrets.
- **Dates** — named formats live in `src/i18n/formats.ts` (used as
  `format.dateTime(date, "medium")`). In a static export the time zone is the
  build machine's (CI = UTC), so dates near midnight may show the UTC day.
- **Locales** — add to `SUPPORTED_LOCALES` and create
  `src/messages/<locale>.json`; RTL locales go in `RTL_LOCALES`.
- **Categories / states / scales** — config maps in `src/config/`.
