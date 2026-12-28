---
name: frontend-code-writer
description: Writes or changes frontend code in this app (pages, React components, styles, UI copy, hooks usage) following the project's conventions. Use when asked to build, add, change, restyle or fix something in the UI, e.g. "agrega un botón", "crea la pantalla de…", "arregla el diseño". Not for reviewing code without changing it (frontend-code-reviewer).
argument-hint: "[what to build or change]"
allowed-tools: Read, Write
---

# Frontend code writer

Make the requested UI change so that it looks and behaves like the code around it.
Answer in the user's language; keep code, comments and docs in English.

## Before writing

1. Read `docs/README.md`, then the `docs/features/` page of the module you are
   changing. It records decisions the code alone does not explain.
2. Read the component you will change, its test, and one similar component.
3. This is Next.js 16. For anything framework-level (routing, layouts, params,
   metadata, fonts), read the guide in `node_modules/next/dist/docs/` first.
   If `node_modules` is missing, say so instead of writing from memory.

## Rules

- **Static export.** The site is plain files on GitHub Pages: no middleware or
  proxy, server actions, `cookies()`/`headers()`, request-reading route
  handlers, or redirects/rewrites in `next.config.ts`.
- **Links.** `Link`/`redirect` come from `@/i18n/navigation`. Raw `<a>` and meta
  URLs go through `withBasePath(env.basePath, …)`, or they break under the
  Pages sub-path.
- **Copy.** Every visible or announced string, `aria-label` included, lives in
  `src/messages/*.json` and is read with `useTranslations`. Do not name games,
  publishers or brands there; `compliance.test.ts` rejects it.
- **Data.** Components use the hooks in `@/lib/query/hooks`, never the
  repository or IndexedDB. Handle loading, empty and error states.
- **Tunables.** Lists, labels and limits belong in `src/config/`. Iterate
  `STATE_ORDER`, `COLLECTIONS` and the like instead of retyping their values.
- **UI primitives.** Reuse `src/components/ui/` (shadcn on `@base-ui/react`, so
  composition uses `render`, not `asChild`). Pass `items` to `Select`, or it
  shows the raw value. Avoid editing the primitives themselves.
- **Styling.** Use the theme tokens (`bg-muted`, `text-muted-foreground`…), not
  literal colours, so both day and night themes work. Use logical spacing
  (`ms-`, `pe-`) for RTL, and `motion-reduce:` on animations.
- **Accessibility.** Native controls, visible labels, keyboard access for
  anything draggable, `aria-hidden` on decorative icons.
- **Icons.** `lucide-react` only. New media, fonts or dependencies need the
  legal check in `legal-advisor` first.
- **Client components.** Add `"use client"` only where hooks or events need it.
  Pages and layouts call `setRequestLocale(locale)`.

## While writing

- Change only what the request needs. Mention unrelated problems; do not fix them.
- `Write` replaces the whole file, so read the current version just before and
  keep everything you are not changing.
- Add or update the test beside the component (`foo.test.tsx`), using
  `renderWithIntl()` and a mocked `@/lib/query/hooks`. Use generic fixture names.
- Update the feature's page in `docs/features/` when behaviour changes.

## Finish

Run `npm run lint`, `npm run typecheck` and the affected tests. These commands
are not pre-approved by this skill; if you cannot run them, say they were not run.
Then report what changed, in which files, and anything left to decide.
