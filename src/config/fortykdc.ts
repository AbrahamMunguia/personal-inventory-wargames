/**
 * How the owner's 40k models are matched to @alpaca-software/40kdc-data
 * datasheets to price them (see src/lib/wargaming/unit-points.ts).
 *
 * Most units match on their own: the model name is compared to the datasheet
 * name ignoring case/accents/punctuation, also trying the "<name> Squad" and
 * singular forms ("Intercessors" → "Intercessor Squad"). Only add entries here
 * for names that cannot be derived that way.
 *
 * Keys are compared after the dataset's own name normalisation, so spelling,
 * case and punctuation of the key do not matter.
 */

/**
 * Inventory faction → dataset faction ids to prefer when a name exists in
 * several factions (e.g. a Rhino is in Space Marines and Grey Knights). A
 * faction whose name already equals a dataset faction needs no entry.
 */
export const FORTYKDC_FACTION_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "Space Marines": ["adeptus-astartes"],
  // Chapter-specific datasheets live under the chapter, shared ones under
  // the Space Marines faction.
  "Space Wolves": ["space-wolves", "adeptus-astartes"],
  "Ultramarines": ["ultramarines", "adeptus-astartes"],
  "Blood Angels": ["blood-angels", "adeptus-astartes"],
  "Dark Angels": ["dark-angels", "adeptus-astartes"],
  "Black Templars": ["black-templars", "adeptus-astartes"],
};

/**
 * Model name → dataset unit id, for names that differ from the datasheet
 * (nicknames, typos, kit names). Leave ambiguous kits out (e.g. a box that
 * builds two datasheets): an unmatched unit simply shows no dataset points.
 */
export const FORTYKDC_UNIT_ALIASES: Readonly<Record<string, string>> = {
  "Marneus Calgar in Armour of Antilochus": "marneus-calgar",
  "Titus": "captain-titus",
  "Trajan Valoris": "trajann-valoris",
  "Gyrfalcon Jetbikes": "gyrfalcon-jetbike-sodality",
  "Infernus Marines": "infernus-squad",
  "Eradicators": "eradicator-squad-with-melta-rifles",
  "Heavy Bolter Marines": "eradicator-squad-with-heavy-bolters",
  "Wolf Scouts Kill Team": "wolf-scouts",
};
