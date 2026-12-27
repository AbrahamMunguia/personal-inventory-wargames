# Dependencies & update log

Check with `npm outdated`. Exact-pinned: `next`, `eslint-config-next`,
`react`, `react-dom` (keep `next` and `eslint-config-next` on the same
version). Everything else uses caret ranges; `package-lock.json` is the source
of truth for CI (`npm ci`).

## 2026-12-27

| Package | From | To | Why |
|---------|------|----|-----|
| @alpaca-software/40kdc-data | 1.5.4 | 1.6.2 | Points from the 9 December 2026 Balance Dataslate (Munitorum Field Manual data_version 1008); no new dependencies |

## 2026-12-02

| Package | From | To | Why |
|---------|------|----|-----|
| @alpaca-software/40kdc-data | 1.5.3 | 1.5.4 | Latest published, for current-edition points on My collections |
| **added** `src/components/ui/switch.tsx` | — | shadcn (base-ui Switch) | Count-finished toggle. `shadcn add` also tried to install an unrelated npm package `cn`; it was removed and the import fixed to `@/lib/utils`. |

## 2026-12-01 update

Applied (all tests, lint, typecheck and static build green afterwards):

| Package | From | To |
|---------|------|----|
| next, eslint-config-next | 16.2.10 | 16.4.6 |
| react, react-dom | 19.2.4 | 19.3.1 |
| @alpaca-software/40kdc-data | 1.0.28 | 1.5.3 |
| @base-ui/react | 1.6.0 | 1.9.0 |
| @hookform/resolvers | 5.4.0 | 5.9.2 |
| @tanstack/react-query | 5.101.2 | 5.108.4 |
| lucide-react | 1.24.0 | 1.85.0 |
| next-intl | 4.13.2 | 4.16.2 |
| react-hook-form | 7.81.0 | 7.92.0 |
| shadcn | 4.13.0 | 4.23.1 |
| zod | 4.4.3 | 4.6.7 |
| tailwindcss, @tailwindcss/postcss | 4.3.2 | 4.3.5 |
| vitest | 4.1.10 | 4.1.12 |
| @vitejs/plugin-react | 6.0.3 | 6.3.0 |
| idb, sonner, tailwind-merge, fake-indexeddb, @types/react(-dom), testing-library | patch/minor | latest in range |
| **added** @vitest/coverage-v8 | — | 4.1.12 |

Held back (major versions — need a dedicated migration):

| Package | Current | Latest | Notes |
|---------|---------|--------|-------|
| typescript | 5.9 | 7.x | Native (Go) compiler; check Next/ESLint tooling support first |
| eslint | 9 | 10 | Confirm `eslint-config-next` supports flat config on v10 |
| vitest | 4 | 5 | Upgrade together with `@vitest/coverage-v8` |
| @testing-library/jest-dom | 6 | 8 | Matchers import path may change |
| @hookform/resolvers | 5 | 7 | Check zod 4 resolver API |
| @types/node | 20 | 26 | Should track the Node runtime (CI uses 24 via `.nvmrc`) |

## Runtime vs build-only

See [legal/third-party-notices.md](legal/third-party-notices.md) for what is
actually shipped to browsers and the licences involved.
