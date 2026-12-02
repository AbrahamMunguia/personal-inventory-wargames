# Third-party notices

What the static build (`out/`) may contain from third parties, and the
attribution each requires. Build-only tooling (Next.js compiler, SWC, sharp,
caniuse-lite, ESLint, Vitest…) is not listed because it is not shipped.

| Component | Licence | Shipped when | Attribution required |
|-----------|---------|--------------|----------------------|
| Next.js, React, React DOM | MIT | Always | No (licence text in package) |
| next-intl, @tanstack/react-query, react-hook-form, zod, idb, sonner, cmdk, @dnd-kit/*, clsx, tailwind-merge, class-variance-authority, next-themes | MIT | Always | No |
| @base-ui/react | MIT | Always | No |
| shadcn/ui component sources (`src/components/ui`) + `shadcn/tailwind.css` | MIT | Always | No |
| lucide-react icons (some derived from Feather) | ISC (Feather ones: MIT) | Always | **Yes** — licence text must travel with copies: shipped as `licenses/lucide.txt`, linked from the About page |
| Tailwind CSS output, tw-animate-css | MIT | Always | No |
| Geist, Geist Mono fonts | SIL OFL 1.1 | Always (self-hosted by `next/font`) | No (font may not be sold on its own) |
| `@alpaca-software/40kdc-data` code | MIT + attribution | Only if `NEXT_PUBLIC_ENABLE_40KDC_LOOKUP=true` | **Yes** — "Powered by 40kdc-data" + link to https://40kdc.alpacasoft.dev |
| 40kdc enrichment data | CC BY 4.0 | Only if the flag above is on | **Yes** — "Alpaca Software and the 40kdc community contributors" + source link |
| Warhammer 40,000 names (inside the dataset) | Games Workshop trademarks | Only if the flag above is on | Disclaimer of non-affiliation (rendered on About page and in the lookup field) |

App icon (`src/app/icon.svg`) is original to this project.
