# Feature: Grading (specification + AI analytics)

Route: `/[locale]/grading/` · Component: `src/components/grading/grading-panel.tsx`

## What it does

1. **Pick a finished build** (select; label = model name + finish date).
   Defaults to the first finished instance.
2. **Specification** — read-only spec summary of the model.
3. **Evidence photo** — `ImageUpload` (see [gallery.md](gallery.md)).
4. **User notes** ("What did you like about this build?") — textarea saved
   with `updateInstanceDescription` (trimmed, ≤ 4000 chars). Optional.
5. **AI-generated analytics** — "Generate analysis" runs the configured
   provider against the user's **own** prior finished builds (not against
   professionals), then stores the result on the instance
   (`aiAnalysis.{summary, comparedInstanceIds, provider, generatedAt}`).

## AI provider seam

- Interface: `AiAnalysisProvider` in `src/lib/ai/provider.ts`.
- Selection: `getAiAnalysisProvider()` reads `NEXT_PUBLIC_AI_PROVIDER`;
  unknown ids fall back to `mock`.
- Default `mock` provider (`mock-provider.ts`) is a **local heuristic, no
  network**:
  - counts this build vs. prior builds of the same definition and overall,
  - compares note length with the average of comparable builds
    (> 120 % "more", < 80 % "shorter"),
  - finds recurring keywords (≥ 4 letters, stop-words removed) present in
    ≥ 40 % of prior notes,
  - compares against up to 5 prior builds (same model first).
- Output text is English-only today (not in the messages file).

## Adding a real LLM later

A static GitHub Pages site cannot keep API keys secret. Options: a separate
backend/proxy, or a bring-your-own-key client flow. Sending user notes/photos
off-device changes the privacy story — update the About copy and
[../legal/copyright-review.md](../legal/copyright-review.md).

## Tests

`lib/ai/mock-provider.test.ts`, `lib/ai/provider.test.ts`.
