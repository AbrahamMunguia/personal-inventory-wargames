# Feature: Workflow board

Route: `/[locale]/workflow/` · Component: `src/components/workflow/workflow-board.tsx`

## What it does

- Kanban with four columns from `STATE_ORDER`: **Unbuilt → Building →
  Painting → Finished**. Each card is one tracked copy (instance), labelled with its
  model name.
- Two ways to move a card (any state → any other state):
  1. **Drag and drop** (@dnd-kit) with pointer (6 px activation distance) or
     keyboard sensor via the grip button.
  2. **"Move to" select** on every card — the accessible, non-drag path.
- State changes go through `useUpdateInstanceState` → repository, which keeps
  `startedAt` (first time building or painting) and `finishedAt` (every time finished).
- Errors surface as toasts (sonner).

## Why these stages

Generic hobby steps that fit any wargame, scale kits and free-style pieces,
chosen by the owner over a longer list. Priming is part of Painting. Any stage
can be skipped or revisited (e.g. a pre-built or unpainted kit). Avoid
game-specific terms such as "Battle Ready", which is Warhammer's own standard.

## Accessibility

- Column titles are headings; drag handle has an `aria-label`.
- Select alternative ensures the board is usable without drag gestures.

## Tests

`workflow-board.test.tsx` (grouping by column, empty column message),
`config/states.test.ts`.

The "Move to" select passes base-ui `items` so it shows translated state
labels instead of raw ids.

## Ideas

- Ordering within a column is insertion order; no manual sort yet.
- Moving away from `finished` keeps `finishedAt` and the evidence photo.
