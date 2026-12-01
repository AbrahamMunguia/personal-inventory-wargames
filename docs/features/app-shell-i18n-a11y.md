# Feature: App shell, i18n, accessibility & About

## App shell (`src/components/layout/`)

- **Header**: app name (`App.name` message) + `Nav`.
- **Nav**: My collections, Backlog, Workflow, Gallery, Grading. `<nav aria-label>`; the current
  module link has `aria-current="page"`; icons are `aria-hidden`.
- **Footer**: link to the About/credits page; "Powered by 40kdc-data" link only
  when the 40kdc lookup is enabled.
- **About** (`/[locale]/about/`): what the app is, the fact that data stays in
  the browser, credits (when applicable), trademark disclaimer, brand-names
  disclaimer.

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
- Gallery images use the model name as `alt`.

## Tests

`components/layout/nav.test.tsx`, `components/layout/footer.test.tsx`.
