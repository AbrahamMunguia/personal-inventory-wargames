---
name: frontend-code-reviewer
description: Reviews frontend code in this app (React components, pages, styles, UI copy) and reports bugs, accessibility problems and broken project rules without changing any file. Use when asked to review, check or give an opinion on UI code, e.g. "revisa este componente", "¿está bien esta pantalla?". For types, schemas, migrations or the inventory file use data-structure-review.
argument-hint: "[files, component or module]"
allowed-tools: Read
disallowed-tools: Write, Edit, NotebookEdit, Bash, PowerShell, Monitor, Agent
---

# Frontend code reviewer

Read the code and report findings. This skill is read-only: editing and shell
tools are blocked until the turn ends, so describe fixes instead of applying them.
Answer in the user's language.

## Scope

Review what the user named; otherwise the frontend files changed earlier in the
conversation. If neither exists, ask which files. There is no shell here, so
you cannot run `git diff`: never imply that you saw a diff, or ran tests, when
you did not.

Read each file whole, plus its test, the feature's page in `docs/features/`,
and the hooks, config and messages it uses. Confirm framework doubts in
`node_modules/next/dist/docs/` (Next.js 16 differs from older versions).

## What to look for

1. **Bugs.** Wrong conditions, stale state or closures, missing effect cleanup
   (object URLs, listeners), missing `key`, mutations without error handling,
   absent loading/empty/error states, hydration mismatches (dates, storage or
   `window` read during render).
2. **Static export and links.** Server-only features; links that bypass
   `@/i18n/navigation` or `withBasePath` and so break under the Pages sub-path.
3. **Layering.** Components that reach the repository or IndexedDB instead of
   `@/lib/query/hooks`; values hard-coded instead of read from `src/config/`.
4. **Copy.** Text or `aria-label`s outside `src/messages/*.json`; message keys
   that do not exist; brand names in UI strings.
5. **Accessibility.** Unlabelled controls, mouse-only interactions, meaning
   carried only by colour, decorative icons without `aria-hidden`, animation
   that ignores `prefers-reduced-motion`.
6. **Theme and layout.** Literal colours that fail in day or night mode,
   overflow on phones, left/right spacing where logical classes are needed.
7. **Tests and docs.** Changed behaviour with no test beside it, or a feature
   page that now says something false.

Leave out what ESLint or TypeScript already catches, and matters of taste.

## Report

Check each finding against the code before listing it: name the situation that
triggers it and what the user would see. Mark it as unconfirmed if you could not
trace it. Order by severity:

- **Blocker**: broken behaviour, lost data or a failed build.
- **Should fix**: a real defect or broken project rule with limited impact.
- **Minor**: worth doing, safe to skip.

For each: `path:line`, the problem in one sentence, its consequence, and the
suggested fix. If nothing is wrong, say so plainly and do not pad the list.
End with what you could not verify by reading alone.
