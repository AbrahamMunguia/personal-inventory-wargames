# Feature: App shell, theme, i18n, accessibility & About

## App shell (`src/components/layout/`)

- **Header**: app name (`App.name` message) + `ThemeToggle` + `Nav`. On narrow
  screens the name and the toggle share the first row and the nav wraps below.
- **Nav**: My collections, Backlog, Workflow, Gallery, Grading. `<nav aria-label>`; the current
  module link has `aria-current="page"`; icons are `aria-hidden`.
- **Footer**: link to the About/credits page; "Powered by 40kdc-data" link only
  when the 40kdc lookup is enabled.
- **About** (`/[locale]/about/`): what the app is, the fact that data stays in
  the browser, credits (when applicable), trademark disclaimer, brand-names
  disclaimer.

## Day / night theme (`src/components/theme/`)

- **Night mode is the default**, whatever the operating system prefers
  (`enableSystem={false}`). Settings live in `src/config/theme.ts`.
- **`ThemeToggle`**: a button named "Night mode" (`Theme.nightMode`) with
  `aria-pressed`; moon icon at night, sun icon by day.
- **Saved choice**: `localStorage["backlog-bench:theme"]` = `light` | `dark`,
  also synced across open tabs. It stays in this browser; it is not part of
  the inventory file. If storage is unavailable the app stays usable and falls
  back to night mode on the next load.
- **`ThemeProvider`** wraps `next-themes`, which puts the `light` / `dark`
  class and `color-scheme` on `<html>`. Colours are the CSS variables under
  `:root` and `.dark` in `src/app/globals.css`; use those tokens (and `dark:`
  variants) rather than literal colours.
- **No flash in the static export**: the exported `<html>` already carries
  `dark`, and the provider's inline script applies a saved `light` while the
  page is parsed, before React loads. With JavaScript disabled the site is in
  night mode.
- **No hydration errors**: the toggle hydrates as the default and then reads
  the saved choice; its icon is picked by CSS.
- **Every `<html>` document** (locale layout, root redirect `app/page.tsx`,
  global 404 `app/not-found.tsx`) needs the `DEFAULT_THEME` class,
  `suppressHydrationWarning`, `globals.css` and a `<ThemeProvider>` in its
  body. `app/theme.test.ts` enforces this. The toggle itself is only in the
  app shell; the redirect and 404 pages follow the saved choice.

## Internationalization

- next-intl with a required `[locale]` URL segment (no middleware in static
  export → no automatic detection; `/` goes to `DEFAULT_LOCALE`).
- Locales: `src/config/locales.ts` (`SUPPORTED_LOCALES = ["en"]`).
- Messages: `src/messages/en.json`. All UI copy must come from here.
- Every server page/layout calls `setRequestLocale(locale)`; client components
  use the `NextIntlClientProvider` messages.
- `<html lang dir>` set from the locale; `RTL_LOCALES` + base-ui
  `DirectionProvider` ready for RTL languages.
- Dates via `useFormatter().dateTime(..., "medium")`.

### Adding a language

1. Add the code to `SUPPORTED_LOCALES`.
2. Copy `src/messages/en.json` to `src/messages/<code>.json` and translate.
3. Rebuild — `generateStaticParams` emits `/<code>/...` pages.

## Accessibility checklist in place

- Labelled form fields (`FieldLabel htmlFor`), error messages via `FieldError`.
- Keyboard-usable kanban (keyboard sensor + "Move to" select).
- Decorative icons hidden; informative icon (photo indicator) has
  `aria-label`.
- Root redirect pages include a visible link fallback.
- The theme toggle is a native button (Tab, Enter, Space) that announces its
  pressed state.
- Gallery images use the model name as `alt`.

## Tests

`components/layout/nav.test.tsx`, `components/layout/footer.test.tsx`,
`components/theme/theme-toggle.test.tsx` (default, saved choice, keyboard,
pre-paint script, hydration), `app/theme.test.ts` (document setup).
