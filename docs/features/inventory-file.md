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
      "squadSize": 5, "points": 80, "painting": 1, "finished": 1 },
    { "category": "scale", "unit": "Tiger I", "scaleRatio": "1:35", "quantity": 1 }
  ]
}
```

### The type (single source of truth)

`src/lib/seed/inventory-entry.ts` defines the contract — use these types
whenever code reads or writes inventory data:

| Type | Fields |
|------|--------|
| `WargamingInventoryEntry` (default) | **`faction`**, **`unit`**, **`quantity`**, `category?: "wargaming"`, `system?`, `points?`, `squadSize?`, `splitFrom?`, `brand?`, stage counts |
| `ScaleInventoryEntry` | `category: "scale"`, **`unit`**, **`quantity`**, **`scaleRatio`**, `brand?`, stage counts |
| `FreestyleInventoryEntry` | `category: "freestyle"`, **`unit`**, **`quantity`**, `technique?`, `brand?`, stage counts |
| `InventoryEntry` | union of the three |
| `InventoryFile` | `$schema?`, `version: 1`, `defaults?: { system? }`, `entries: InventoryEntry[]` |

Stage counts = `building?`, `painting?`, `finished?` (plus `ongoing?`, the old
name of `painting`, still accepted so earlier exports load).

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
- `building` / `painting` / `finished` = how many of those copies are at that
  stage (the rest are Unbuilt). Their sum must be ≤ `quantity`.
- `splitFrom` = earlier generic names (same faction) this unit was listed
  under. Browsers that already hold copies under those names move them here
  instead of creating duplicates. The export does not write it, so keep it
  when pasting an export over the file.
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
| New item | Create the model + `quantity` copies (honouring the stage counts) |
| Same faction+name already typed in the UI | Adopt it, top copies up to `quantity`, move them forward to the file's stages |
| `quantity` raised in the file | Add the extra copies (Unbuilt unless the progress also changed) |
| Stage counts changed in the file | Move copies **forward** until that many have reached each stage; the furthest along move first |
| `quantity` or progress lowered | Nothing removed or moved back |
| Model deleted in the app | Not re-created |
| Model edited in the app (notes, photos, state…) | Kept. A state is only touched when the file's progress for that item changes, and only forward |
| `points` added or changed in the file | Set on the model, unless the owner typed other points in the app |
| New item with `splitFrom` | Copies stored under the old names move to it (state, notes and photo kept); only the missing ones are created. The generic model is deleted once empty |
| Other fields changed in the file for an existing item (system, `squadSize`…) | **Not** propagated |

`seedLog` remembers the last `appliedQuantity`, `appliedPoints` and
`appliedProgress` (per stage) for each item, which is how a file change is told apart from a
change made in the app.

When something was added or moved a toast says how many copies; an invalid
file shows an error toast and logs details to the console.

## Export (`Export inventory` button on Backlog)

Downloads `inventory.json` built from the current browser data
(`buildInventoryFile`) as `InventoryEntry` objects with `faction`, `unit`,
`quantity` first; a shared wargaming `system` becomes `defaults.system`;
current stage counts are included. Wargaming models without a
faction are exported with `"faction": ""` — fill it in before committing
(validation rejects it). Workflow to
"save" changes made in the app:

1. Backlog → **Export inventory**.
2. Replace `src/data/inventory.json` with the download, commit, push.
3. The deploy rebuilds the site; other browsers pick up the new entries.

`parseInventoryFile(buildInventoryFile(...))` round-trips (tested).

## Warhammer 40,000 entries (owner's list, 2026-12-02)

The owner's definitive Space Marines list; it replaces the three example
entries used before (all three are still in it, now Finished). Their status
words map to `finished` (done), `painting` (in progress) and Unbuilt (todo).

Total: 40 entries, 67 tracked copies: 58 Finished, 6 Painting, 3 Unbuilt.

- Squads use `quantity` = squads and `squadSize` = miniatures per squad.
  Repeated lines in the list were added up into one entry.
- Spellings follow the official product names where they could be matched
  (e.g. [Kaius Konorius](https://www.warhammer.com/en-AU/shop/space-marines-kaius-konorius-2026),
  [Victrix Honour Guard](https://www.warhammer.com/en-CA/shop/ultramarines-victrix-honour-guard-2025)).
- Assumptions to confirm with the owner: "jump marines" =
  Assault Intercessors with Jump Packs; Victrix Honour Guard (12 miniatures) =
  4 squads of 3, the size of the kit; the two Chaplain lines = 2 copies;
  "Titus" and "Titus Lord of Ultramar" = separate models; "Heavy Bolter
  Marines" keeps the owner's wording.
- Updated 2026-12-27: added Company Heroes (1 squad of 4, finished); the
  second Land Speeder and both Repulsors are now finished. The owner wrote
  "impulsor" and confirmed they meant the 2 Repulsors in progress.
- Caanok Var is an Iron Hands character; it stays under `Space Marines`, the
  faction the owner listed it in.

### Chaos Space Marines (added 2026-12-02)

Total: 13 entries, 23 tracked copies: 12 Finished, 2 Painting, 9 Unbuilt.

- Lines for the same unit were added up (e.g. Chaos Terminators = 4 squads of
  5; the two Defiler lines = 2).
- "Kravek" is [Kravek Morne](https://www.warhammer.com/en-GB/shop/chaos-space-marines-kravek-morne-2026),
  "hellbrute" the Helbrute and the Rhino the Chaos Rhino.
- Confirmed by the owner: Legionaries come in squads of 10, so the 30 are 3
  squads. Chosen: 2 squads of 5.

### Space Wolves (added 2026-12-02)

Total: 10 entries, 14 tracked copies, all Unbuilt (the owner listed them as
todo).

- The two Blood Claws lines = 2 squads of 10. Wolf Guard Terminators: 15 =
  3 squads of 5.
- Box sizes the owner did not state: Grey Hunters 1 squad of 10; Wolf Guard
  Headtakers and Hunting Wolves 3 each
  ([kit](https://www.warhammer.com/en-GB/shop/space-wolves-wolf-guard-headtakers-2025));
  Wolf Scouts Kill Team 6 operatives
  ([kit](https://www.warhammer.com/en-US/shop/kill-team-wolf-scouts-2026)).

### Adeptus Custodes (added 2026-12-02)

Total: 12 entries, 17 tracked copies, all Unbuilt (the owner listed them as
todo).

- Sisters of Silence appeared twice: 2 squads of 5.
- Group sizes the owner did not state: Sentinel Guard Sodality 1 squad of 6
  (the [kit](https://www.warhammer.com/en-DK/shop/legio-custodes-sentinel-guard-sodality-2026)),
  Venatari and Allarus Custodians 1 squad of 3 each. The 4 Gyrfalcon Jetbikes,
  like other vehicles, are tracked one by one.
- Inquisitor Draxus is not a Custodes model; it stays in the faction the owner
  listed it in.

### Imperial Knights (added 2026-12-02)

Total: 4 entries, 8 tracked copies: 4 Finished (the Armigers), 4 Unbuilt.

- The two "dominus knight valiant/castellan" lines are one entry with 2
  copies: it is a dual-build kit and the owner did not say which build.
- "destrier" is the
  [Knight Destrier](https://www.warhammer.com/en-GB/shop/imperial-knights-knight-destrier-2026).

### Thousand Sons (added 2026-12-02)

Total: 5 entries, 11 tracked copies: 9 Finished, 2 Unbuilt.

- Rubric Marines and Scarab Occult Terminators: 1 squad of 5 each.
- The 4 Exalted Sorcerers and 4 Sekhetar Robots (a
  [kit](https://www.warhammer.com/en-GB/shop/thousand-sons-sekhetar-robots-2025)
  of two) are tracked one by one.

## Halo: Flashpoint entries (researched 2026-12-02)

Owned once each: starter set v1.0 (Spartan Edition, confirmed by the owner),
Fireteam Grizzly, Fireteam Cerberus Pack, Rise of the Banished, Feet First
Into Hell. Faction groups `Spartans` / `ODST` / `Banished` were the owner's
choice.

Exact models and points were added on 2026-12-27. The generic entries used
before (Spartan, Spartan Mark V [B], Jiralhanae, Banished Elite…) were split
with `splitFrom`.

| Box | Entries (copies) | Source |
|-----|------------------|--------|
| Spartan Edition (20) | Mk VII, Brawler, Zvezda, Deadeye: 2 of each of their two loadouts; Sangheili Mercenary: Energy Sword, Needler, Plasma Rifle, Pulse Carbine (1 each) | [TechRaptor review](https://techraptor.net/tabletop/reviews/halo-flashpoint-spartan-edition-and-paint-set-review), [Mantic Games Wiki](https://manticgameswiki.com/index.php/Spartan_Edition) |
| Fireteam Grizzly (4) | CQB (Energy Sword), Gungnir (Plasma Launcher), HAZOP (M45 Shotgun), JFO (Concussion Rifle) | [Mantic](https://www.manticgames.com/halo-flashpoint/unsc/fireteam-grizzly/) |
| Fireteam Cerberus (4) | CQB (Gravity Hammer), Gungnir (M319), HAZOP (Spike Rifle), JFO (H-165) | [Mantic collection page](https://haloflashpoint.com/the-app/my-collection/), [Halopedia](https://www.halopedia.org/Halo:_Flashpoint) |
| Rise of the Banished (13) | Atriox; 8 Jiralhanae, one per profile; 4 Sangheili Mercenaries, same four as above | [Mantic box](https://www.manticgames.com/halo-flashpoint/rise-of-the-banished-boxed-set/), [Mantic Mercenaries](https://www.manticgames.com/halo-flashpoint/halo-flashpoint-banished/sangheili-mercenaries/) |
| Feet First Into Hell (18) | Buck, Dare, ODST Captain (2), 2nd Lieutenant (2); 2 of each of the two loadouts of Special Purpose Trooper, Bullfrog and Firebreak | [Mantic box](https://haloflashpoint.com/products/feet-first-into-hell/), [review: eight types, two copies each](https://gamingtrend.com/reviews/feet-first-into-hell-review-dropping-in-hot-for-halo-flashpoint/) |

Total: 59 miniatures.

- **Inferred:** Mantic publishes counts, not loadouts, for Rise of the
  Banished. One Jiralhanae per profile comes from its eight product-photo
  labels; the four Mercenaries from the separate Mercenaries pack.
- **Points** are the base cost in a UNSC or Banished fireteam. Some units cost
  less in the ODST Corps and Jiralhanae Hunting Party detachments; that is not
  modelled. Three community sources from Oct-Dec 2026 agree on them; they were
  not checked against Mantic's own list builder, which holds the current values.

## Gundam Assemble entries (researched 2026-12-02)

Owned once each: Starter Set 01, Deluxe Set 01 (One Year War) and the Gundam
Assemble editions of card-game starter decks ST01, ST02 and ST04. All are
unpainted, so every copy starts as Unbuilt. Factions are grouped by in-universe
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
- The file uses official spellings ("Techmarine", "Roboute Guilliman"…) so
  entries also match the optional 40kdc lookup.

## Tests

`lib/seed/inventory-file.test.ts`, `lib/seed/inventory-schema.test.ts`,
`lib/seed/apply-seed.test.ts`,
`lib/seed/run-seed.test.ts`, `lib/db/client.test.ts` (v1 → v2 migration),
`components/inventory/inventory-seeder.test.tsx`,
`components/inventory/export-inventory-button.test.tsx`.
