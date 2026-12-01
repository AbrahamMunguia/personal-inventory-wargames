# Feature: Personal inventory file (preload + export)

Files: `src/data/inventory.json`, `src/lib/seed/*`,
`src/lib/db/seed-log.ts`, `src/components/inventory/*`

The app is for a single owner, so their collection lives in the repository
as a JSON file. On every page load the app merges it into the browser's
IndexedDB, so a fresh browser (or a new device) starts with the whole
collection already in the Backlog.

## File format (`src/data/inventory.json`)

```json
{
  "version": 1,
  "defaults": { "category": "wargaming", "system": "Warhammer 40,000" },
  "items": [
    "Space Marines - Repulsor Executioner - 3",
    "Space Marines - Techmarine - 2",
    "Space Marines - Roboute Guilliman - 1",
    { "name": "Intercessors", "faction": "Space Marines", "quantity": 2,
      "squadSize": 5, "points": 80, "ongoing": 1, "finished": 1 },
    { "name": "Tiger I", "category": "scale", "scaleRatio": "1:35", "quantity": 1 }
  ]
}
```

- **Compact line**: `"Faction - Name - Quantity"` or `"Name - Quantity"`. The
  last segment is the quantity, the first (with 3+ segments) the faction;
  names may contain ` - `.
- **Object** fields: `name` (required), `quantity` (required, copies/boxes
  owned, 0–999), `category` (`wargaming` | `scale` | `freestyle`), `faction`,
  `system`, `brand`, `points`, `squadSize`, `scaleRatio` (required for
  `scale`), `technique`, `ongoing`, `finished`.
- `defaults` are merged into every item (item values win).
- `quantity` = number of **tracked copies**. A 5-model squad bought twice is
  `squadSize: 5, quantity: 2`.
- `ongoing` / `finished` = how many of those copies start in that state on
  first import (the rest go to Backlog). `ongoing + finished ≤ quantity`.
- Identity = `category + faction + name`, case/whitespace-insensitive.
  Duplicates in the file are an error (merge them and add up quantities).

Validation: `parseInventoryFile()` reports every problem at once
(`InventoryFileError`). `src/lib/seed/inventory-file.test.ts` validates the
real file, so a typo fails `npm test` / CI **before** it is deployed.

## Preload rules (`applyInventorySeed`)

Runs once per page load (`runInventorySeed`, memoized) from the
`<InventorySeeder />` in `app/[locale]/layout.tsx`. It is idempotent and never
destructive; a `seedLog` IndexedDB store (DB v2) remembers what was applied.

| Situation | Result |
|-----------|--------|
| New item | Create the model + `quantity` copies (honouring `ongoing`/`finished`) |
| Same faction+name already typed in the UI | Adopt it, top copies up to `quantity` |
| `quantity` raised in the file | Add the extra copies to Backlog |
| `quantity` lowered | Nothing removed |
| Model deleted in the app | Not re-created |
| Model edited in the app (notes, photos, state…) | Kept — the file never overwrites app data |
| Fields changed in the file for an existing item (points, system…) | **Not** propagated (only quantity is) |

When something was added a toast says how many copies; an invalid file shows
an error toast and logs details to the console.

## Export (`Export inventory` button on Backlog)

Downloads `inventory.json` built from the current browser data
(`buildInventoryFile`): compact lines when an item only has
faction/name/quantity, objects otherwise; a shared wargaming `system` becomes
a default; current `ongoing`/`finished` counts are included. Workflow to
"save" changes made in the app:

1. Backlog → **Export inventory**.
2. Replace `src/data/inventory.json` with the download, commit, push.
3. The deploy rebuilds the site; other browsers pick up the new items.

`parseInventoryFile(buildInventoryFile(...))` round-trips (tested).

## Things to know

- The file is bundled into the public GitHub Pages build — anyone with the URL
  can read the list. Don't put private notes in it.
- Faction/unit names are your own collection notes; see
  [../legal/copyright-review.md](../legal/copyright-review.md).
- The example uses the spellings "Techmarine" and "Roboute Guilliman"
  (the official forms) so they also match the optional 40kdc lookup.

## Tests

`lib/seed/inventory-file.test.ts`, `lib/seed/apply-seed.test.ts`,
`lib/seed/run-seed.test.ts`, `lib/db/client.test.ts` (v1 → v2 migration),
`components/inventory/inventory-seeder.test.tsx`,
`components/inventory/export-inventory-button.test.tsx`.
