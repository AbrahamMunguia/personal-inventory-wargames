# Project documentation

Backlog Bench — a personal inventory and backlog tracker for scale models,
wargaming miniatures and free-style (3D printed / sculpted) pieces. Runs
entirely in the browser (IndexedDB) and is deployed as a static site to GitHub
Pages.

The original product brief is the root [`README.md`](../README.md). This folder
describes **what is actually built** and is meant to be read by humans and by
coding agents before making changes.

## Start here

| Doc | Read it when |
|-----|--------------|
| [architecture.md](architecture.md) | You need the stack, folder map, data model, or extension seams |
| [configuration.md](configuration.md) | You add/change an env var or config map |
| [testing.md](testing.md) | You write or run tests |
| [dependencies.md](dependencies.md) | You update packages |
| [deployment/github-pages.md](deployment/github-pages.md) | You touch `next.config.ts`, routing, or the workflows |
| [legal/copyright-review.md](legal/copyright-review.md) | You add assets, third-party data, brand names, or a dependency |
| [legal/third-party-notices.md](legal/third-party-notices.md) | You need the attribution list |

## Features

| Module | Route | Doc |
|--------|-------|-----|
| My collections (games → factions, search/filter/sort) | `/[locale]/collections/` | [features/my-collections.md](features/my-collections.md) |
| Backlog (create/edit models, tracked copies) | `/[locale]/backlog/` | [features/backlog.md](features/backlog.md) |
| Workflow (kanban) | `/[locale]/workflow/` | [features/workflow.md](features/workflow.md) |
| Gallery (finished builds with photo) | `/[locale]/gallery/` | [features/gallery.md](features/gallery.md) |
| Grading (spec, notes, AI analytics) | `/[locale]/grading/` | [features/grading.md](features/grading.md) |
| Personal inventory file (preload + export) | `src/data/inventory.json`, Backlog | [features/inventory-file.md](features/inventory-file.md) |
| Wargaming unit lookup (opt-in 40kdc) | inside the model form | [features/wargaming-unit-lookup.md](features/wargaming-unit-lookup.md) |
| App shell, day/night theme, i18n, a11y, About/credits | all pages, `/[locale]/about/` | [features/app-shell-i18n-a11y.md](features/app-shell-i18n-a11y.md) |

## Project skills

Claude Code skills live in `.claude/skills/<name>/SKILL.md` and are shared
through the repository. Claude picks them by their description, or run one with
`/<name>`.

| Skill | Use it to | Tools |
|-------|-----------|-------|
| `frontend-code-writer` | Build or change UI | Read, Write |
| `frontend-code-reviewer` | Review UI code | Read only |
| `data-structure-review` | Review types, schemas, migrations, inventory format | Read only |
| `legal-advisor` | Assess copyright/licences, maintain `docs/legal/` | Read, Write |
| `wargame-research` | Research a wargame and its data sources, write its brief | Read, Grep, Glob, WebSearch, WebFetch |
| `wargame-code-writer` | Add a researched wargame through config and data | Read, Grep, Glob, Write, Edit |

`allowed-tools` only pre-approves tools; it does not block the others. The two
read-only skills therefore also list the built-in editing and shell tools in
`disallowed-tools`, which blocks them until the end of the turn. Tools from
connected MCP servers are not covered. In the others, unlisted tools (such as
`Bash`) follow the usual permission prompts.

## Project agents

Claude Code agents live in `.claude/agents/<name>.md`. Ask for one by name ("use
the add-wargame agent to add …"), mention it with `@agent-<name>`, or start a
session with `claude --agent <name>`.

| Agent | Use it to | Skills it loads |
|-------|-----------|-----------------|
| `add-wargame` | Add a new game from its name to working code | `wargame-research`, then `wargame-code-writer` |

The two skills meet in a brief, `docs/wargames/<id>.md`
([about the folder](wargames/README.md)), so each can also be run on its own.

## Rules of thumb for agents

1. This is **Next.js 16** — check `node_modules/next/dist/docs/` before
   framework-level changes (see `AGENTS.md`).
2. Keep the app **static-export compatible**: no proxy/middleware, server
   actions, route handlers using `Request`, `cookies()`/`headers()`, or
   next.config redirects/rewrites/headers.
3. Use `Link`/`redirect` from `@/i18n/navigation` (basePath + locale aware).
   For raw `<a>`/meta URLs use `withBasePath(env.basePath, …)`.
4. All UI copy lives in `src/messages/*.json`; all tunables in `src/config/`.
5. Data access only through `src/lib/query/hooks.ts` → `ModelRepository`.
6. Run `npm run lint && npm run typecheck && npm test` and a build with
   `NEXT_PUBLIC_BASE_PATH=/personal-inventory-wargames` before finishing.
7. Do not add third-party media, fonts, data, or trademarked names without
   updating `docs/legal/`.
8. Inventory data (`src/data/inventory.json`, seeding, export) is always typed
   with `InventoryEntry` / `InventoryFile` from
   `src/lib/seed/inventory-entry.ts` — entries are `faction` / `unit` /
   `quantity`. Change the type and its zod schema together, then run
   `npm run inventory:schema`.
