# Feature: Backlog (create / edit models)

Route: `/[locale]/backlog/` · Page: `src/app/[locale]/backlog/page.tsx` (client)

## What it does

- Lists every **model definition** as a card (`ModelDefinitionCard`).
- **Add a model** opens a dialog with `ModelForm`; **Edit** reuses the same
  form pre-filled from the definition.
- Per card:
  - category badge, brand (free text), spec summary (`specSummary()`),
  - **Add a tracked copy** → new instance in `unbuilt`,
  - **Start as painting** → new instance in `painting` (sets `startedAt`),
  - list of tracked copies (`InstanceCard`: state badge, relevant date,
    photo indicator),
  - **Delete model** — disabled while the model has tracked copies (the
    repository enforces it too).
- Empty state message when there are no models.
- **Export inventory** downloads the collection as `inventory.json`; models
  listed in `src/data/inventory.json` are preloaded on start — see
  [inventory-file.md](inventory-file.md).

## Form (`src/components/models/model-form.tsx`)

| Field | Applies to | Notes |
|-------|-----------|-------|
| Name | all | required |
| Category | all | `scale`, `wargaming`, `freestyle` (from `CATEGORY_ORDER`) |
| Brand | all | optional free text; not validated against any list |
| Scale ratio | scale | select from `COMMON_SCALE_RATIOS` or "Custom…" + text; required |
| Faction / army | wargaming | optional free text; part of the model's identity for the inventory file |
| Points / Squad size / Game system | wargaming | numbers ≥ 0 / ≥ 1; system is free text with suggestions from `COLLECTIONS` — it decides the My collections tab |
| Unit lookup | wargaming | **only when `NEXT_PUBLIC_ENABLE_40KDC_LOOKUP=true`** — see [wargaming-unit-lookup.md](wargaming-unit-lookup.md) |
| Technique | freestyle | optional free text |

Form values are strings; `toModelDefinitionInput()` converts them to the
domain input, which the repository re-validates with
`modelDefinitionInputSchema`.

## Requirements traced from the README

- Every model has its own id ✔ (`crypto.randomUUID()`)
- Repeated models tracked independently ✔ (definitions vs. instances)
- New items go to Unbuilt, optionally Building/Painting, never Finished ✔
- Squads treated as one packaged model ✔ (`squadSize`)
- Unlimited backlog ✔

## Tests

`model-form.test.tsx`, `category-fields/wargaming-fields.test.tsx`,
`lib/db/repository.test.ts`, `lib/domain/schemas.test.ts`,
`lib/domain/spec-summary.test.ts`.

## Known gaps / ideas

- No UI to delete a single tracked copy (definition delete requires none).
- `model-form.tsx` triggers a React Compiler lint warning
  (`react-hooks/incompatible-library`) because it passes RHF's `watch` down;
  switching the child to `useWatch` would remove it.
