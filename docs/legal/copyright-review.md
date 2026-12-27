# Copyright, licence & trademark review

_Last reviewed: 2026-12-02._ Not legal advice — this is an engineering review of
what the public GitHub Pages build ships and the mitigations applied in code.
Re-run it whenever a dependency, asset or UI string that names a third party is
added.

## Summary

| # | Item | Risk | Status / workaround |
|---|------|------|---------------------|
| 1 | `@alpaca-software/40kdc-data` dataset (Warhammer 40,000 unit names, factions, points) | **High** if shipped publicly without credit; trademark exposure | **Opt-in**, off by default. When off the package is aliased to a stub and **not shipped**. When on, licence credit + CC BY attribution + GW trademark disclaimer are rendered. |
| 2 | `40kdc-data` licence credit text | Medium (licence breach) | Fixed. Old text "Wargaming reference data powered by 40kdc-data." did not match the required wording. Now exactly **"Powered by 40kdc-data"** with a link to https://40kdc.alpacasoft.dev. |
| 3 | `40kdc-data` enrichment data under **CC BY 4.0** | Medium | Credit to "Alpaca Software and the 40kdc community contributors" + link to the source repo on the About page. |
| 4 | `src/app/favicon.ico` from create-next-app (Vercel triangle logo) | Medium (third-party trademark as site icon) | Removed. Replaced with an original SVG mark at `src/app/icon.svg`. |
| 5 | Unused create-next-app SVGs in `public/` (`next.svg`, `vercel.svg`, …) | Low | Deleted. `public/` now ships no media. |
| 6 | UI copy naming third-party marks (e.g. placeholder "Warhammer 40,000") | Low | Placeholders made generic; marks only appear in disclaimer strings. |
| 7 | Test fixtures using "Stormtrooper" (Lucasfilm/Disney mark) | Very low (not shipped) | Renamed to "Rifle Squad". README example kept as the owner's own wording. |
| 7b | `src/data/inventory.json` (owner's collection: Warhammer 40,000, Halo: Flashpoint and Gundam Assemble units) | Low | Factual list of the owner's own models, names used only to identify them (nominative use); no rules text or images. Halo: Flashpoint entries also carry one points number per owned unit (facts, for owned units only; community repositories without a licence were consulted as reference, none is copied or shipped). It **is public** on GitHub Pages. Covered by the About-page trademark disclaimer. |
| 7c | My collections tab names: Warhammer 40,000 (Games Workshop), Gundam Assemble (Sotsu/Sunrise/Bandai Namco), Halo: Flashpoint (Microsoft; published by Mantic Games) | Low | Nominative use to label the owner's own models; kept in `src/config/collections.ts`, no logos or artwork. All three named in the About-page disclaimer; `compliance.test.ts` fails if a collection brand is missing from it. |
| 8 | User-typed brands / model names | Low | Stored only in the user's browser (IndexedDB); About page notes that names belong to their owners. Nothing is uploaded. |
| 9 | User-uploaded evidence photos | Low | Stay local in IndexedDB; never published by the static site. |
| 10 | Geist / Geist Mono fonts (`next/font/google`) | None | SIL OFL 1.1; self-hosted at build time. |
| 11 | npm dependencies shipped to the browser | None found | MIT / ISC / Apache-2.0 / BSD / BlueOak / 0BSD. LGPL (`sharp`/libvips), CC-BY (`caniuse-lite`) and SWC binaries are **build-time only** and do not end up in `out/`. |
| 12 | Project's own licence | Open question | The repository has **no `LICENSE` file**, so by default all rights are reserved. Choosing one is the owner's decision. |
| 13 | Icons for games and factions in My collections | Low | Generic symbols from Lucide only; no official logos, crests or emblems, and none chosen to copy one. Publisher artwork and fan redraws were rejected: a free licence on a redraw does not cover the trademark or the underlying design. `compliance.test.ts` limits the two icon config files to `lucide-react` imports. |
| 15 | My collections: current-edition points per unit (from the same 40kdc dataset) | Low on top of #1 | Uses the **same opt-in flag**: off → no dataset, cards show only the owner's typed points. On → base point costs are displayed (numerical facts per the package README; no rules text), with the existing "Powered by 40kdc-data" + CC BY credits. Copy says "40kdc-data", never a game or publisher name, so `compliance.test.ts` stays green. `src/config/fortykdc.ts` holds only matching aliases (unit/faction names already in the owner's inventory and dataset ids), no points. |
| 14 | Lucide / Feather licence notice | Low (licence condition) | Fixed. Minified bundles drop the notice, so `public/licenses/lucide.txt` ships the full text, linked from the About page; a test fails if it drifts from the installed package. |

## 1. The 40kdc dataset in detail

From the package README (`node_modules/@alpaca-software/40kdc-data/README.md`):

- Code: MIT + attribution requirement.
- Enrichment data: CC BY 4.0, attribution _"Alpaca Software and the 40kdc
  community contributors"_.
- **Public deployment requirement:** any publicly accessible app that ships the
  package must show the text **"Powered by 40kdc-data"** with a link to
  https://40kdc.alpacasoft.dev in a user-accessible place.
- The package states it stores no rules/ability text — only numeric facts and
  community-authored structures.

Remaining exposure even with credit: unit and faction names are Games Workshop
trademarks/IP. GW's IP policy for fan works is restrictive, so the safest
public default is **not to ship the data**.

### Workaround implemented

1. **Feature flag** `NEXT_PUBLIC_ENABLE_40KDC_LOOKUP` — only the exact string
   `"true"` enables it (`src/config/env.ts`, `src/lib/wargaming/unit-lookup.ts`).
2. **Build-time alias** — `next.config.ts` maps `@alpaca-software/40kdc-data` to
   `src/lib/wargaming/40kdc-data.stub.ts` when the flag is off. Result: `out/`
   drops from ~16 MB to ~2.3 MB and contains no dataset.
3. **Lazy loading** — when on, the dataset is `import()`-ed on first search
   (or when the Warhammer 40,000 tab of My collections needs points), so it is
   not in any page's initial JS.
4. **Attribution only when shipped** — the footer credit, About-page CC BY
   credit and the lookup's "not affiliated with Games Workshop" note are
   rendered only when the flag is on. The general trademark disclaimer is
   always on the About page.
5. **Deploy default** — `.github/workflows/deploy-pages.yml` passes
   `vars.ENABLE_40KDC_LOOKUP || 'false'`. To turn it on for the public site set
   the repository variable `ENABLE_40KDC_LOOKUP=true`.
6. **Regression guard** — `src/lib/legal/compliance.test.ts` fails if the
   credit wording changes, the CC BY credit disappears, the workflow default
   flips, third-party marks leak into non-disclaimer UI strings, the Vercel
   favicon returns, or media files are added to `public/`.

## Checklist for future changes

- Adding an image, icon, font or sound? Make sure it is original or under a
  licence that allows redistribution, and record it in
  [third-party-notices.md](third-party-notices.md).
- Adding a UI string that names a game, publisher or brand? Prefer generic
  wording. If unavoidable, add the key to `ALLOWED_KEYS` in
  `compliance.test.ts` **and** explain why here.
- Adding a runtime dependency? Check its licence (`npm view <pkg> license`) and
  any attribution requirement.
- Connecting a real AI provider? User notes/photos would leave the browser —
  update the About copy and this review (privacy + content licensing).
