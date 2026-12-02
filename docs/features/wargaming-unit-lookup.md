# Feature: Wargaming unit lookup (opt-in)

Files: `src/lib/wargaming/unit-lookup.ts`,
`src/lib/wargaming/40kdc-data.stub.ts`,
`src/components/models/category-fields/wargaming-fields.tsx`

## What it does (when enabled)

In the wargaming section of the model form, a combobox searches the
`@alpaca-software/40kdc-data` Warhammer 40,000 dataset (≥ 2 characters, up to
8 results). Picking a unit fills:

- `externalUnitId`, `externalUnitName`, `externalFactionName`
- `points` — base points for the minimum model count, when the dataset has a
  matching tier
- `squadSize` — minimum model count

All values remain editable; the lookup is a convenience, not a constraint.

The same flag also turns on **current-edition points on My collections**
(`src/lib/wargaming/unit-points.ts`, see
[my-collections.md](my-collections.md#points-warhammer-40000-current-edition-from-40kdc-data)),
which shares the lazily loaded dataset (`loadFortyKdcDataset()`).

## Enabling / disabling

| Where | How |
|-------|-----|
| Local | `NEXT_PUBLIC_ENABLE_40KDC_LOOKUP=true` in `.env.local`, restart dev server |
| GitHub Pages | Repo variable `ENABLE_40KDC_LOOKUP=true`, re-run deploy |

Only the exact string `"true"` enables it.

| | Off (default) | On |
|--|--|--|
| Combobox in form | hidden | shown + "not affiliated with Games Workshop" note |
| My collections points | typed on each model | current-edition base cost from the dataset (fallback: typed) |
| Dataset in `out/` | **no** (aliased to stub in `next.config.ts`) | yes, as a lazily loaded ~14 MB chunk |
| Footer "Powered by 40kdc-data" | hidden | shown (licence requirement) |
| About page CC BY credit | hidden | shown |

Why it is off by default: see [../legal/copyright-review.md](../legal/copyright-review.md).

## Implementation notes

- `isFortyKdcLookupEnabled()` and `loadDataset()` read
  `process.env.NEXT_PUBLIC_ENABLE_40KDC_LOOKUP` **literally** so Next inlines
  it; in tests use `vi.stubEnv` + `vi.resetModules()`.
- The dataset module is loaded once (`import()` cached in a module-level
  promise).
- `useUnitSuggestions` drops stale async responses.

## Tests

`lib/wargaming/unit-lookup.test.ts` (with a fake dataset),
`lib/wargaming/40kdc-data.stub.test.ts`,
`components/models/category-fields/wargaming-fields.test.tsx`,
`components/layout/footer.test.tsx`, `lib/legal/compliance.test.ts`.
