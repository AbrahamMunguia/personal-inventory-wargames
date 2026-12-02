/**
 * Icons for the faction sub-sections of "My collections".
 *
 * Every icon is a generic symbol from the same set (lucide, ISC licence), so
 * all games and factions share one visual style. None of them is, or imitates,
 * an official logo, crest or emblem - do not replace them with publisher
 * artwork or fan redraws of it (see docs/legal/copyright-review.md).
 */
import {
  ArrowDownToLine,
  ChessKnight,
  ChevronsUp,
  CircleDashed,
  Crown,
  Flag,
  Flame,
  Globe,
  Handshake,
  Landmark,
  LayoutGrid,
  Rocket,
  Scale,
  Shield,
  Skull,
  Snowflake,
  Users,
  WandSparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { CollectionId } from "./collections";

/** Keys are faction ids as built by factionKey() ("G Team" → "g-team"). */
export const FACTION_ICONS: Record<
  CollectionId,
  Readonly<Record<string, LucideIcon>>
> = {
  "warhammer-40k": {
    "adeptus-custodes": Landmark,
    "chaos-space-marines": Skull,
    "imperial-knights": ChessKnight,
    "space-marines": Shield,
    "space-wolves": Snowflake,
    "thousand-sons": WandSparkles,
  },
  "gundam-assemble": {
    "earth-alliance": Handshake,
    "earth-federation": Globe,
    "g-team": Users,
    gjallarhorn: Scale,
    oz: Crown,
    tekkadan: Wrench,
    zeon: Rocket,
  },
  "halo-flashpoint": {
    banished: Flame,
    odst: ArrowDownToLine,
    spartans: ChevronsUp,
  },
};

/** Any faction without its own entry above. */
export const DEFAULT_FACTION_ICON: LucideIcon = Flag;
/** Models that have no faction. */
export const NO_FACTION_ICON: LucideIcon = CircleDashed;
/** The "All factions" side tab. */
export const ALL_FACTIONS_ICON: LucideIcon = LayoutGrid;
