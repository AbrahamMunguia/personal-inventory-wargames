# Feature: Gallery

Route: `/[locale]/gallery/` · Component: `src/components/gallery/gallery-grid.tsx`

## What it does

- Responsive grid (2/3/4 columns) of **finished instances that have an
  evidence photo**.
- Each tile: photo (object URL from the IndexedDB blob via
  `useEvidenceImageUrl`, revoked on unmount), model name (also used as `alt`),
  category badge, first lines of the user's notes.
- Empty state explains that finished builds with a photo will appear here.

## Evidence photo rules (shared with Grading)

- Upload UI: `src/components/models/image-upload.tsx` (rendered in Grading).
- Only when the instance is `finished`.
- Types: `NEXT_PUBLIC_ALLOWED_IMAGE_MIME_TYPES` (default PNG, JPEG).
- Size: `NEXT_PUBLIC_MAX_IMAGE_SIZE_MB` (default 50 MB).
- Validated in the UI **and** in the repository (`validateImageFile`).
- One photo per instance; uploading again replaces it and deletes the old blob.
- Photos never leave the browser.

## Tests

`image-upload.test.tsx`, `lib/images/validate-image.test.ts`,
repository image tests.
