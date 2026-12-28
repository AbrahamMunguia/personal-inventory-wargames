---
name: wargame-code-writer
description: Writes the code that adds a wargame to this app as its own category in My collections (collection entry, factions, icons, disclaimer, inventory, tests, docs) using only configuration and data, with no logic tied to one game. Use once the game has been researched, e.g. "crea la categoría de Infinity", "agrega el juego a la app". For researching the game use wargame-research.
argument-hint: "[game id with a brief in docs/wargames]"
allowed-tools: Read, Grep, Glob, Write, Edit
---

# Wargame code writer

Add a researched wargame to the app. Every game goes through the same code; what
changes is configuration and data. Answer in the user's language; keep code,
comments and docs in English.

## Before writing

1. Read the brief at `docs/wargames/<id>.md`. If it is missing or `blocked`, stop
   and ask for `wargame-research` first. Do not fill gaps from memory.
2. Read `docs/features/my-collections.md`, `docs/features/inventory-file.md` and
   each file you are about to change.

## What "category" means here

When the owner says a game needs its category, that is an entry in `COLLECTIONS`:
a tab in My collections with its factions. It is **not** the `Category` type
(`scale`, `wargaming`, `freestyle`): every wargame is already `wargaming`. A new
game never touches `src/lib/domain/`, the database version or the inventory
format.

## Stay game-agnostic

- No game's name or id in components, hooks or `src/lib/`. No
  `if (collectionId === "…")`.
- If the game seems to need special behaviour, first try to express it with the
  existing fields: `faction`, `points`, `squadSize`, `system`. A weapon loadout
  can be part of the unit name.
- If it still does not fit, stop and propose an optional field on
  `CollectionConfig` that any game could use, and let the owner decide.
- `pointsSource: "40kdc"` belongs to one dataset. Leave it out: without it the
  app uses the points stored on each model.

## Changes, in order

1. **`src/config/collections.ts`**: append to `COLLECTIONS` (the order is the tab
   order) with `id`, `label`, `system`, `aliases` and `icon`. Case, spaces,
   punctuation and accents are ignored when matching, so only list aliases that
   differ in letters or digits. No alias may match another game's.
2. **`src/config/faction-icons.ts`**: add a key for the new id; it is required,
   even as `{}`. Faction keys are what `factionKey()` returns ("G Team" →
   `g-team`). A faction without an entry shows a flag.
3. **Icons**: from `lucide-react` only. None may repeat across games, factions
   and generic entries, and none may imitate an official emblem.
4. **`src/messages/en.json`**: extend `About.trademarkDisclaimer` with the
   brief's trademark notice. No other message may name the game.
5. **`src/data/inventory.json`**: only models the owner said they have. Keys
   start with `faction`, `unit`, `quantity`; add `system` with the exact value
   from step 1, because the file's default system is another game. Add `points`
   and `squadSize` only when the brief has them. Omit stages the owner did not
   state. `category + faction + unit` must be unique in the whole file, across
   games.
6. **Tests**:
   - `src/lib/legal/compliance.test.ts`: add the new marks to `TRADEMARKS`.
   - `src/lib/collections/collection-view.test.ts`: the `collectionForSystem`
     cases and the "counts models per collection" totals.
   - `src/components/collections/collections-view.test.tsx`: the expected tabs.

   Update only what is true because there is one more game. If another test
   fails, the code is wrong, not the test.
7. **Docs**: the game and its icons in `docs/features/my-collections.md`; its
   entries in `docs/features/inventory-file.md`, linking to the brief; the names
   and data in `docs/legal/copyright-review.md`, with its `Last reviewed` date.

A dataset or a new dependency is a separate change that needs the owner's
approval. If approved, follow how the existing one is isolated: opt-in, off by
default, loaded lazily, credited (`docs/features/wargaming-unit-lookup.md`).

## Finish

Run `npm run lint`, `npm run typecheck`, `npm test` and
`NEXT_PUBLIC_BASE_PATH=/personal-inventory-wargames npm run build`. These
commands are not pre-approved by this skill; if you cannot run them, say they
were not run. The first three can run at the same time.

Then search `src/components`, `src/lib` and `src/app` for the game's name and id:
outside tests there must be no match.

Report the files changed, the result of each check, and anything left to decide.
