---
name: data-structure-review
description: Reviews this app's data structures (domain types, zod schemas, IndexedDB stores and migrations, the inventory.json format, seed and export) for consistency and data-loss risks, without changing any file. Use when asked to review or plan a change to the data model, a new field, state, category, store or migration, e.g. "revisa la estructura de datos", "¿cómo guardo…?".
argument-hint: "[type, schema, store or proposed change]"
allowed-tools: Read
disallowed-tools: Write, Edit, NotebookEdit, Bash, PowerShell, Monitor, Agent
---

# Data structure review

Check that a data structure, existing or proposed, is consistent across its
layers and safe for collections already saved in browsers. This skill is
read-only: editing and shell tools are blocked until the turn ends.
Answer in the user's language.

The user's data lives only in IndexedDB in their browser. There is no server
copy, so a bad migration cannot be repaired afterwards. Weigh that risk first.

## Read first

| Layer | Files |
|-------|-------|
| Overview | `docs/architecture.md`, `docs/features/inventory-file.md` |
| Domain types and validation | `src/lib/domain/types.ts`, `src/lib/domain/schemas.ts` |
| Storage and migrations | `src/lib/db/schema.ts`, `src/lib/db/client.ts`, `src/lib/db/repository.ts` |
| Inventory file | `src/lib/seed/inventory-entry.ts`, `src/data/inventory.json`, `src/data/inventory.schema.json` |
| Preload and export | `src/lib/seed/apply-seed.ts`, `src/lib/seed/inventory-file.ts`, `src/lib/db/seed-log.ts` |
| Lists shown in the UI | `src/config/states.ts`, `src/config/categories.ts`, `src/config/collections.ts` |

Read the layers the question touches, and their tests.

## Checks

1. **Layers agree.** Domain types and zod schemas match in fields, optionality
   and limits. Inventory types match their schemas (`TypesMatch`), and the
   generated `inventory.schema.json` reflects them.
2. **Migrations.** A change to stored shape bumps `DB_VERSION` and adds a new
   `if (oldVersion < N)` block; earlier blocks are never edited. The block
   covers every store that holds the old shape, `seedLog` included, and works
   from any older version as well as a fresh install.
3. **Old records.** A new field is optional, or is filled in by the migration.
   Readers cope with records written before it existed.
4. **Old files.** Earlier exports of `inventory.json` still load (as `ongoing`
   does for `painting`), or the format `version` changes with a conversion.
5. **Preload stays safe.** It remains idempotent and never deletes or moves back
   what the owner did in the app. Changes to an item's identity
   (`category + faction + unit`) do not create duplicates; see `splitFrom`.
6. **Round trip.** What export writes, import accepts. Name any field that is
   lost, and whether that is documented.
7. **Invariants.** Definition versus instance is respected (what the box is /
   one physical copy). Stage counts add up to at most `quantity`. Photos exist
   only on finished copies, and replaced blobs are deleted. Multi-store writes
   that must succeed together share a transaction.
8. **Modelling.** No duplicated or derivable data without a reason; illegal
   combinations are ruled out by the type (discriminated unions); indexes match
   real queries; names agree with the existing vocabulary.

## Report

Start with a verdict: safe, safe with changes, or risks losing data. Then list
findings by severity, each with `path:line`, a concrete record or sequence of
steps that fails, and the fix. For a proposed change, add the list of files to
touch in order, the migration it needs in words or a short snippet, and the
tests that would prove it. Say what you could not verify by reading alone, and
never claim that a test or migration was run.
