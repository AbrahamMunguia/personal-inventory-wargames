import { Bot, Crosshair, Swords, type LucideIcon } from "lucide-react";

/**
 * "My collections" tabs. A wargaming model belongs to a collection when its
 * `wargaming.system` matches one of the aliases (case, spacing and
 * punctuation are ignored - see normalizeSystem()).
 *
 * Game names are the publishers' trademarks, used only to identify which of
 * the owner's models belong where; the About page carries the disclaimer
 * (src/lib/legal/compliance.test.ts checks every label is covered).
 *
 * To add a collection: append an entry here. Order = tab order.
 */
export interface CollectionConfig {
  id: string;
  /** Tab label (proper noun - not translated). */
  label: string;
  /** Canonical system name, suggested in the model form and docs. */
  system: string;
  /** Other spellings of `system` that also map to this collection. */
  aliases: readonly string[];
  /** Generic symbol, never the game's logo (see faction-icons.ts). */
  icon: LucideIcon;
  /**
   * Where unit points come from. "40kdc" prices units with the current
   * edition's base costs from @alpaca-software/40kdc-data (only when that
   * opt-in integration is enabled); otherwise, or when absent, the points
   * typed on each model are used.
   */
  pointsSource?: "40kdc";
}

export const COLLECTIONS = [
  {
    id: "warhammer-40k",
    label: "Warhammer 40,000",
    system: "Warhammer 40,000",
    aliases: ["Warhammer 40k", "Warhammer 40000", "WH40K", "40k", "W40K"],
    icon: Swords,
    pointsSource: "40kdc",
  },
  {
    id: "gundam-assemble",
    label: "Gundam Assemble",
    system: "Gundam Assemble",
    aliases: [],
    icon: Bot,
  },
  {
    id: "halo-flashpoint",
    label: "Halo: Flashpoint",
    system: "Halo: Flashpoint",
    aliases: ["Halo Flashpoint"],
    icon: Crosshair,
  },
] as const satisfies readonly CollectionConfig[];

export type CollectionId = (typeof COLLECTIONS)[number]["id"];

export const DEFAULT_COLLECTION_ID: CollectionId = COLLECTIONS[0].id;
