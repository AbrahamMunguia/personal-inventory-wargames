import { describe, it, expect } from "vitest";
import { factionKey } from "@/lib/collections/collection-view";
import { COLLECTIONS } from "./collections";
import {
  ALL_FACTIONS_ICON,
  DEFAULT_FACTION_ICON,
  FACTION_ICONS,
  NO_FACTION_ICON,
} from "./faction-icons";

const reserved = [DEFAULT_FACTION_ICON, NO_FACTION_ICON, ALL_FACTIONS_ICON];

describe("collection and faction icons", () => {
  it("gives every game its own icon", () => {
    const icons = COLLECTIONS.map((collection) => collection.icon);
    expect(new Set(icons).size).toBe(COLLECTIONS.length);
  });

  it("uses keys that factionKey() can actually produce", () => {
    for (const factions of Object.values(FACTION_ICONS)) {
      for (const key of Object.keys(factions)) {
        expect(factionKey(key)).toBe(key);
      }
    }
  });

  it("never repeats an icon among games, factions and generic entries", () => {
    const icons = [
      ...COLLECTIONS.map((collection) => collection.icon),
      ...Object.values(FACTION_ICONS).flatMap((factions) => Object.values(factions)),
      ...reserved,
    ];
    expect(new Set(icons).size).toBe(icons.length);
  });
});
