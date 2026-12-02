# Testing

## Commands

| Command | What |
|---------|------|
| `npm test` | Vitest, single run (CI) |
| `npm run test:watch` | watch mode |
| `npm run test:coverage` | v8 coverage → text summary + `coverage/index.html` |
| `npm run lint` | ESLint (next core-web-vitals + TS) |
| `npm run typecheck` | `tsc --noEmit` (also enforces inventory type ↔ schema parity) |
| `npm run inventory:schema` | regenerate `src/data/inventory.schema.json` |

Config: `vitest.config.mts` (jsdom, `@` alias → `src`, setup
`src/test/setup.ts` which loads jest-dom matchers and `fake-indexeddb/auto`).

## Conventions

- Tests sit next to the code: `foo.ts` → `foo.test.ts(x)`.
- Render components that use translations with `renderWithIntl()`
  (`src/test/render-with-intl.tsx`) so assertions use real English copy.
- Components call data only through `@/lib/query/hooks`; mock that module
  (`vi.mock("@/lib/query/hooks", ...)`) instead of standing up a QueryClient.
- Repository tests use the real `idb` code over fake-indexeddb; reset with
  `resetDbConnectionForTests()` + `indexedDB.deleteDatabase(DB_NAME)`.
  Create files with `node:buffer`'s `File` (jsdom's File does not round-trip).
- Env-dependent code: prefer pure functions (`buildEnv(raw)`). For code that
  reads `process.env.NEXT_PUBLIC_*` at call time use `vi.stubEnv` and
  `vi.unstubAllEnvs()`; re-import with `vi.resetModules()` when module state
  is cached.
- Never load the real 40kdc dataset in tests — mock
  `@alpaca-software/40kdc-data`.
- Use generic fixture names (no third-party trademarks) — enforced for UI
  strings by `src/lib/legal/compliance.test.ts`.

## Inventory (34 files, 216 tests at time of writing)

| Area | Files |
|------|-------|
| Config | `config/env.test.ts`, `base-path.test.ts`, `paths.test.ts`, `states.test.ts`, `faction-icons.test.ts` |
| Domain | `lib/domain/schemas.test.ts`, `spec-summary.test.ts` |
| Data | `lib/db/repository.test.ts`, `lib/images/validate-image.test.ts` |
| AI | `lib/ai/mock-provider.test.ts`, `provider.test.ts` |
| Wargaming | `lib/wargaming/unit-lookup.test.ts`, `unit-points.test.ts`, `40kdc-data.stub.test.ts` |
| Inventory file | `lib/seed/inventory-file.test.ts` (also validates the real `src/data/inventory.json`), `inventory-schema.test.ts` (JSON Schema drift), `apply-seed.test.ts`, `run-seed.test.ts`, `lib/db/client.test.ts` (migrations) |
| Collections | `lib/collections/collection-view.test.ts`, `components/collections/collections-view.test.tsx` |
| Theme | `components/theme/theme-toggle.test.tsx` (stub `matchMedia`; runs the exported inline script and hydrates over it), `app/theme.test.ts` (every `<html>` document is themed) |
| Legal guard | `lib/legal/compliance.test.ts` |
| Fonts | `app/fonts.test.ts` (theme font tokens ↔ next/font variables; jsdom cannot check computed fonts) |
| Components | `inventory/inventory-seeder.test.tsx`, `inventory/export-inventory-button.test.tsx`, `models/instance-card.test.tsx`, `layout/nav.test.tsx`, `layout/footer.test.tsx`, `models/model-form.test.tsx`, `models/category-fields/wargaming-fields.test.tsx`, `models/image-upload.test.tsx`, `workflow/workflow-board.test.tsx` |

Coverage at time of writing: ~57 % statements (shadcn `ui/` excluded).

## Gaps worth filling next

- `GradingPanel`, `GalleryGrid`, `ModelDefinitionCard`, `BacklogPage` have
  no component tests.
- `useGenerateAiAnalysis` / `useEvidenceImageUrl` hooks are untested.
- No end-to-end test of the exported site (e.g. Playwright against `out/`
  served under the base path).
