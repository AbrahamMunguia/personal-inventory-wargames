# Feature: Personal inventory file (preload + export)

Files: `src/data/inventory.json`, `src/lib/seed/*`,
`src/lib/db/seed-log.ts`, `src/components/inventory/*`

The app is for a single owner, so their collection lives in the repository
as a JSON file. On every page load the app merges it into the browser's
IndexedDB, so a fresh browser (or a new device) starts with the whole
collection already in the Backlog.

## File format (`src/data/inventory.json`)

Every entry is **faction - unit - quantity**:

```json
{
  "$schema": "./inventory.schema.json",
  "version": 1,
  "defaults": { "system": "Warhammer 40,000" },
  "entries": [
    { "faction": "Space Marines", "unit": "Repulsor Executioner", "quantity": 3 },
    { "faction": "Space Marines", "unit": "Techmarine", "quantity": 2 },
    { "faction": "Space Marines", "unit": "Roboute Guilliman", "quantity": 1 },
    { "faction": "Space Marines", "unit": "Intercessors", "quantity": 2,
      "squadSize": 5, "points": 80, "ongoing": 1, "finished": 1 },
    { "category": "scale", "unit": "Tiger I", "scaleRatio": "1:35", "quantity": 1 }
  ]
}
```

### The type (single source of truth)

`src/lib/seed/inventory-entry.ts` defines the contract — use these types
whenever code reads or writes inventory data:

| Type | Fields |
|------|--------|
| `WargamingInventoryEntry` (default) | **`faction`**, **`unit`**, **`quantity`**, `category?: "wargaming"`, `system?`, `points?`, `squadSize?`, `brand?`, `ongoing?`, `finished?` |
| `ScaleInventoryEntry` | `category: "scale"`, **`unit`**, **`quantity`**, **`scaleRatio`**, `brand?`, `ongoing?`, `finished?` |
| `FreestyleInventoryEntry` | `category: "freestyle"`, **`unit`**, **`quantity`**, `technique?`, `brand?`, `ongoing?`, `finished?` |
| `InventoryEntry` | union of the three |
| `InventoryFile` | `$schema?`, `version: 1`, `defaults?: { system? }`, `entries: InventoryEntry[]` |

Bold = required. Unknown keys are rejected (so a typo like `"unti"` or the old
`"name"` fails loudly).

Three layers stay in sync automatically:

1. **TypeScript types** above (what code uses).
2. **zod schemas** in the same file (runtime validation). A compile-time
   `TypesMatch` assertion makes `npm run typecheck` fail if schema and type
   drift apart.
3. **`src/data/inventory.schema.json`** — generated from the zod schema; the
   JSON file points to it via `$schema`, so VS Code autocompletes
   `faction`/`unit`/`quantity` and underlines mistakes. After changing the
   types run `npm run inventory:schema`; a test fails if the committed schema
   is stale.

### Meaning of the fields

- `quantity` = number of **tracked copies** (boxes/kits). A 5-model squad
  bought twice is `"squadSize": 5, "quantity": 2`.
- `ongoing` / `finished` = how many of those copies start in that state on
  first import (the rest go to Backlog). `ongoing + finished ≤ quantity`.
- `defaults.system` fills `system` on wargaming entries that omit it.
- Identity = `category + faction + unit`, case/whitespace-insensitive.
  Duplicates in the file are an error (merge them and add up quantities).

Validation: `parseInventoryFile()` reports every problem at once
(`InventoryFileError`, e.g. `entries.2.quantity: …`). A unit test validates
the real file, so a typo fails `npm test` / CI **before** it is deployed.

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
(`buildInventoryFile`) as `InventoryEntry` objects with `faction`, `unit`,
`quantity` first; a shared wargaming `system` becomes `defaults.system`;
current `ongoing`/`finished` counts are included. Wargaming models without a
faction are exported with `"faction": ""` — fill it in before committing
(validation rejects it). Workflow to
"save" changes made in the app:

1. Backlog → **Export inventory**.
2. Replace `src/data/inventory.json` with the download, commit, push.
3. The deploy rebuilds the site; other browsers pick up the new entries.

`parseInventoryFile(buildInventoryFile(...))` round-trips (tested).

## Halo: Flashpoint entries (researched 2026-12-02)

Owned once each: starter set v1.0 (Spartan Edition, confirmed by the owner),
Fireteam Grizzly, Fireteam Cerberus Pack, Rise of the Banished, Feet First
Into Hell. Faction groups `Spartans` / `ODST` / `Banished` were the owner's
choice.

| Box | Entries (copies) | Source |
|-----|------------------|--------|
| Spartan Edition | Spartan (16), Banished Elite (4) | [Mantic pre-order post](https://www.manticgames.com/news/halo-flashpoint-available-to-pre-order/) |
| Fireteam Grizzly | CQB, Gungnir, HAZOP, JFO (1 each) | [Mantic](https://www.manticgames.com/halo-flashpoint/unsc/fireteam-grizzly/) |
| Fireteam Cerberus | Spartan Mark V [B] (4) — per-model loadouts not published | [Mantic](https://haloflashpoint.com/products/fireteam-cerberus-spartan-pack/) |
| Rise of the Banished | Atriox (1), Jiralhanae (8), Sangheili Mercenary (4) — types not published | [Mantic](https://www.manticgames.com/halo-flashpoint/rise-of-the-banished-boxed-set/) |
| Feet First Into Hell | Buck, Dare (1 each), ODST Captain (2), 2nd Lieutenant (2), Special Purpose Trooper (4), Air Assault Bullfrog (4), Firebreak (4) | [Mantic](https://haloflashpoint.com/products/feet-first-into-hell/) |

Total: 59 miniatures. When a generic entry (Spartan, Jiralhanae…) is split
into specific units later, remember the preload never removes copies already
in a browser.

## Gundam Assemble entries (researched 2026-12-02)

Owned once each: Starter Set 01, Deluxe Set 01 (One Year War) and the Gundam
Assemble editions of card-game starter decks ST01, ST02 and ST04. All are
unpainted, so every copy starts in Backlog. Factions are grouped by in-universe
side (owner's choice). There is no Assemble edition of ST05 (the official
Bandai list marks special editions for ST01-ST04 only).

| Product | Miniatures | Source |
|---------|------------|--------|
| Starter Set 01 | RX-78-2 Gundam, Char's Zaku II, Epyon, Wing Zero Custom, Barbatos Lupus Rex, Vidar | [Bandai Namco store](https://store.bandainamcoent.com/merchandise/gundam/assemble-starter-set-01) |
| Deluxe Set 01 | RX-78-2 Gundam, Guncannon, Guntank, GM, Ball, White Base, Zaku II, Zaku I, Dom, Oggo, Zeong, Zeong Head, Musai | [Newtype](https://newtype.us/p/gGlYN4M4iXFuM1f0jTkG/h/gundam-assemble-deluxe-set-01) |
| ST01A Heroic Beginnings | Gundam (TP-001), Guncannon (TP-002), Guntank (TP-003) | [Cameshouse](https://cameshouse.com/4582769843624/) |
| ST02A Wings of Advance | Leo, Leo space type (TP-004A/B), Tallgeese (TP-005) | [Cameshouse](https://cameshouse.com/4582769843648/), [Hobby Watch](https://hobby.watch.impress.co.jp/docs/news/1665105.html) |
| ST04A SEED Strike | Launcher Strike (TP-009), Sword Strike (TP-010), Skygrasper (Aile Striker) | [Cameshouse](https://cameshouse.com/4582769843686/), [Hobby Watch](https://hobby.watch.impress.co.jp/docs/news/1665105.html) |

Total: 28 miniatures. The same unit from several products is one entry with the
quantities added up (RX-78-2 Gundam x3, Guncannon x2, Guntank x2).

## Things to know

- The file is bundled into the public GitHub Pages build — anyone with the URL
  can read the list. Don't put private notes in it.
- Faction/unit names are your own collection notes; see
  [../legal/copyright-review.md](../legal/copyright-review.md).
- The example uses the spellings "Techmarine" and "Roboute Guilliman"
  (the official forms) so they also match the optional 40kdc lookup.

## Tests

`lib/seed/inventory-file.test.ts`, `lib/seed/inventory-schema.test.ts`,
`lib/seed/apply-seed.test.ts`,
`lib/seed/run-seed.test.ts`, `lib/db/client.test.ts` (v1 → v2 migration),
`components/inventory/inventory-seeder.test.tsx`,
`components/inventory/export-inventory-button.test.tsx`.
