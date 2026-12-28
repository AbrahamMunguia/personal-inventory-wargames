# Feature: My collections

Route: `/[locale]/collections/` (first item in the nav) ·
Components: `src/components/collections/*` ·
Logic: `src/lib/collections/collection-view.ts`,
`src/lib/wargaming/unit-points.ts` ·
Config: `src/config/collections.ts`, `src/config/fortykdc.ts`

A read-only overview of the owner's main miniature games, grouped by faction.

## Layout

1. **Game tabs** (horizontal): Warhammer 40,000 · Gundam Assemble ·
   Halo: Flashpoint, each with its model count.
2. **Toolbar** (shared by all tabs):
   - text search: every word must appear in the unit name, faction, brand or
     linked 40kdc unit name (case/accent-insensitive);
   - state filter: All / Unbuilt / Building / Painting / Finished — keeps units with at
     least one copy in that state;
   - sort: Name (default, A→Z), Number of copies, Points per unit, Total
     points (points × counted copies), Progress (% finished) + an
     ascending/descending toggle. Picking a field sets its natural direction
     (A→Z for name, biggest first otherwise). Ties fall back to name; units
     without a value (e.g. no points) always go last.
   - **Count finished copies in points** switch (on by default). Off, finished
     copies are left out of every points total (cards, faction headings,
     total-points sort). It is not a filter: "Clear filters" leaves it alone.
3. **Faction side tabs** (vertical, sticky; a horizontal scroll row on
   phones): "All factions" + one tab per faction with its unit count.
   - *All factions*: every faction section, each introduced by a **big
     uppercase faction heading** that acts as the separator, with a large
     **approximate points total** (`≈ 4,520 pts`, the sum of the section's
     cards) and units · copies (· N units without points).
   - Picking a faction shows only that section. If search/filter hides the
     selected faction, the view falls back to All factions.
4. **Unit cards**: name (+ ×squad size), copies, points per copy and — with
   several copies, or when the switch leaves some out — the total of the
   counted copies ("3 of 4 counted"), a count per stage in use (empty stages are hidden),
   progress bar (`role="progressbar"`).
   Cards in a row keep their own height (`items-start`), so opening one does
   not stretch its neighbours.

### Expanding a unit's copies

When a unit has **more than one copy**, its copies badge becomes a toggle
(base-ui `Collapsible`, wrapped in `src/components/ui/collapsible.tsx`).
Clicking it slides open the list of individual copies; clicking again slides
it closed. Each copy is a row with:

- "Copy N" — numbered oldest first (`createdAt`), so numbers are stable;
- the most relevant date for its state (Added / Started / Finished — same
  wording as the Backlog instance cards, via `useInstanceDateLabel`);
- its notes (one line, truncated), a photo icon if it has evidence, its
  points (struck through, "not counted" for screen readers, when the switch
  leaves finished copies out) and its state badge.

Open state is obvious at a glance: the badge fills with the primary colour,
its chevron turns 180°, and the whole card gets a primary ring. The panel
animates its height (`--collapsible-panel-height`) and fades; the rows
cascade in with a short stagger. All motion is disabled under
`prefers-reduced-motion`. Units with 0 or 1 copy keep a plain badge.

The copies come from `CollectionUnit.instances` (built in
`buildCollectionUnits`). The list is read-only — move or edit copies on
Workflow/Backlog.

Factions are always A→Z (case-insensitive); models without a faction go last
under "No faction". The chosen sort applies within each faction.

## Points (Warhammer 40,000: current edition from 40kdc-data)

The Warhammer 40,000 tab (`pointsSource: "40kdc"` in `COLLECTIONS`) prices
each unit with the **current edition's** base cost from
`@alpaca-software/40kdc-data` (latest published version; at the time of
writing 1.6.2 → 11th edition, data as of 2026-12-09). A note under "Showing X
of Y units" names the edition and date.

- **Base cost only**: one squad of the model's `squadSize` (or the datasheet's
  minimum when unset or not a valid size), priced as the 1st copy in an army.
  No wargear surcharges, enhancements, allied/detachment pricing or "3rd+
  copy costs more" rules. Every copy of a unit costs the same.
- **Matching** (`createUnitPointsResolver`): the inventory has only names, so a
  model is matched to a datasheet by name, ignoring case/accents/punctuation
  and also trying "<name> Squad" and the singular ("Intercessors" →
  "Intercessor Squad"). A datasheet in the model's faction wins
  (`FORTYKDC_FACTION_ALIASES` maps e.g. "Space Marines" →
  `adeptus-astartes`), then current datasheets over Legends. A unit id picked
  with the model-form lookup (`externalUnitId`) is used first. Names that
  cannot be derived go in `FORTYKDC_UNIT_ALIASES` (`src/config/fortykdc.ts`).
- **No match** → the points typed on the model are used and tagged
  "manual"; with none either, the card says "No points data" and the faction
  heading counts it as "without points". With the inventory of 2026-12-27,
  78 of 84 Warhammer 40,000 entries match; the rest (ambiguous kits that
  build two datasheets, or units the dataset lacks) are left unpriced on
  purpose — add an alias to price them.
- The datasheet name is shown under the points when it differs from the
  model's name, and it is searchable.
- The dataset is loaded lazily (large chunk) once per session through
  TanStack Query (`useUnitPointsResolver`); the page shows "Loading points
  data…" meanwhile and falls back to the models' own points on failure.

**Opt-in**: the dataset is only bundled when
`NEXT_PUBLIC_ENABLE_40KDC_LOOKUP=true` (same switch as the
[unit lookup](wargaming-unit-lookup.md), see
[../legal/copyright-review.md](../legal/copyright-review.md)). With it off,
every tab uses the points typed on each model, exactly as before.

Other games (Gundam Assemble, Halo: Flashpoint) always use the points stored
on each model: typed in the app or preloaded from the
[inventory file](inventory-file.md), which has them for Halo: Flashpoint.

## Which models appear where

Only **wargaming** models are shown. A model belongs to a collection when its
`wargaming.system` matches that collection's `system` or one of its
`aliases`, ignoring case, spaces, punctuation and accents
(`normalizeSystem`). Examples that map to Warhammer 40,000: "Warhammer
40,000", "warhammer 40k", "WH40K", "40k".

How to get a model into a tab:

- In the model form, the **Game system** field suggests the canonical names
  (HTML `datalist` from `COLLECTIONS`).
- In `src/data/inventory.json`, set `defaults.system` or a per-entry `system`
  (e.g. `"system": "Gundam Assemble"`).

Models with another or no system simply don't show up here (they are still in
Backlog/Workflow).

## Icons

Every game tab, faction side tab and faction heading has an icon. All come
from one set, [Lucide](https://lucide.dev) (ISC), already used by the rest of
the app, so style and stroke weight match. They are decorative
(`aria-hidden`); the name is always next to them.

| Where | Icon |
|-------|------|
| Warhammer 40,000 / Gundam Assemble / Halo: Flashpoint | Swords / Bot / Crosshair |
| Space Marines / Chaos Space Marines / Space Wolves | Shield / Skull / Snowflake |
| Adeptus Custodes / Imperial Knights / Thousand Sons | Landmark / ChessKnight / WandSparkles |
| Earth Federation / Earth Alliance / Zeon | Globe / Handshake / Rocket |
| OZ / G Team / Tekkadan / Gjallarhorn | Crown / Users / Wrench / Scale |
| Spartans / ODST / Banished | ChevronsUp / ArrowDownToLine / Flame |
| All factions / any other faction / no faction | LayoutGrid / Flag / CircleDashed |

Game icons live on `COLLECTIONS[].icon`; faction icons in
`src/config/faction-icons.ts`, keyed by `factionKey()` ("G Team" →
`g-team`). To give a new faction its own icon add one line there; until then it
shows the Flag. Never use official logos, crests or emblems, or fan redraws of
them, and do not pick a symbol that copies one — see
[../legal/copyright-review.md](../legal/copyright-review.md).

## Adding a game

The `add-wargame` agent does all of this (see
[../README.md](../README.md#project-agents)). By hand:

Append to `COLLECTIONS` in `src/config/collections.ts` (`id`, `label`,
`system`, `aliases`, `icon`) and give its id a key in `FACTION_ICONS`
(`src/config/faction-icons.ts`; `{}` is enough). Then extend `About.trademarkDisclaimer` in
`src/messages/en.json` — `src/lib/legal/compliance.test.ts` fails if a
collection's brand is not named in the disclaimer.

## Accessibility

- Both tab sets are real ARIA tablists (base-ui): arrow keys move between
  games (←/→) and factions (↑/↓, `aria-orientation="vertical"`).
- Each faction section is a `region` labelled by its heading.
- "Showing X of Y units" is announced politely when filters change.
- Search, state and sort controls have visible labels; the direction button
  has an `aria-label` describing the current order and the action.
- The copies toggle is a real `<button>` named by its visible text ("3
  copies") with `aria-expanded`/`aria-controls`; the opened list is an `<ol>`
  labelled "Copies of <unit>".
- The count-finished switch is a base-ui `role="switch"` wrapped in its
  visible `<label>`; points loading/failure messages are `role="status"`.

## Fixes made along the way

- On phones the faction row was centred by the base tab list, so with several
  factions the first tabs fell outside the scrollable area; it is now
  `justify-start`.
- `src/components/ui/tabs.tsx` did not forward `orientation` to base-ui, so
  vertical tabs had horizontal keyboard behaviour and no `aria-orientation`.
- Selects showed raw values (e.g. "backlog") because base-ui's `items` prop
  was missing; the new selects and the Workflow "Move to" select now pass it.

## Not done / ideas

- Filters, tab and faction selection are not kept in the URL or storage
  (reset on reload).
- No per-faction sorting (factions are always A→Z).
- No editing from this page — use Backlog/Workflow.

## Tests

`lib/collections/collection-view.test.ts` (matching, stats, search, state
filter, every sort, grouping, dataset vs manual points, count-finished
totals), `lib/wargaming/unit-points.test.ts` (datasheet matching and base
pricing on a fake dataset), `components/collections/collections-view.test.tsx`
(tabs, side tabs, search, clear filters, direction toggle, empty state, unit
card, expanding/collapsing copies, faction points totals, per-copy points,
count-finished switch, loading/error notes), `components/layout/nav.test.tsx`,
`lib/legal/compliance.test.ts`.
