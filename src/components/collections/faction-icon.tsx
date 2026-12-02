import { createElement } from "react";
import {
  DEFAULT_FACTION_ICON,
  FACTION_ICONS,
  NO_FACTION_ICON,
} from "@/config/faction-icons";
import type { CollectionId } from "@/config/collections";
import { NO_FACTION_KEY } from "@/lib/collections/collection-view";

/** Decorative: the faction name is always shown next to it. */
export function FactionIcon({
  collectionId,
  factionKey,
  className,
}: {
  collectionId: CollectionId;
  factionKey: string;
  className?: string;
}) {
  const icon =
    factionKey === NO_FACTION_KEY
      ? NO_FACTION_ICON
      : (FACTION_ICONS[collectionId][factionKey] ?? DEFAULT_FACTION_ICON);
  return createElement(icon, { className, "aria-hidden": true });
}
