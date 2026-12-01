# Feature: My collections

Route: `/[locale]/collections/` (first item in the nav) ·
Components: `src/components/collections/*` ·
Logic: `src/lib/collections/collection-view.ts` ·
Config: `src/config/collections.ts`

A read-only overview of the owner's main miniature games, grouped by faction.

## Layout

1. **Game tabs** (horizontal): Warhammer 40,000 · Gundam Assemble ·
   Halo: Flashpoint, each with its model count.
2. **Toolbar** (shared by all tabs):
   - text search: every word must appear in the unit name, faction, brand or
     linked 40kdc unit name (case/accent-insensitive);
   - state filter: All / Backlog / Ongoing / Finished — keeps units with at
     least one copy in that state;
   - sort: Name (default, A→Z), Number of copies, Points per unit, Total
     points (points × copies), Progress (% finished) + an ascending/descending
     toggle. Picking a field sets its natural direction (A→Z for name,
     biggest first otherwise). Ties fall back to name; units without a value
     (e.g. no points) always go last.
3. **Faction side tabs** (vertical, sticky; a horizontal scroll row on
   phones): "All factions" + one tab per faction with its unit count.
   - *All factions*: every faction section, each introduced by a **big
     uppercase faction heading** that acts as the separator, with totals
     (units · copies · total points).
   - Picking a faction shows only that section. If search/filter hides the
     selected faction, the view falls back to All factions.
4. **Unit cards**: name (+ ×squad size), copies, points / total points,
   Backlog/Ongoing/Finished counts, progress bar (`role="progressbar"`).

Factions are always A→Z (case-insensitive); models without a faction go last
under "No faction". The chosen sort applies within each faction.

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

## Adding a game

Append to `COLLECTIONS` in `src/config/collections.ts` (`id`, `label`,
`system`, `aliases`). Then extend `About.trademarkDisclaimer` in
`src/messages/en.json` — `src/lib/legal/compliance.test.ts` fails if a
collection's brand is not named in the disclaimer.

## Accessibility

- Both tab sets are real ARIA tablists (base-ui): arrow keys move between
  games (←/→) and factions (↑/↓, `aria-orientation="vertical"`).
- Each faction section is a `region` labelled by its heading.
- "Showing X of Y units" is announced politely when filters change.
- Search, state and sort controls have visible labels; the direction button
  has an `aria-label` describing the current order and the action.

## Fixes made along the way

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
filter, every sort, grouping), `components/collections/collections-view.test.tsx`
(tabs, side tabs, search, clear filters, direction toggle, empty state, unit
card), `components/layout/nav.test.tsx`, `lib/legal/compliance.test.ts`.
