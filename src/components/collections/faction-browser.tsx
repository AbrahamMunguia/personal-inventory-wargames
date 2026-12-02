"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CollectionId } from "@/config/collections";
import { ALL_FACTIONS_ICON as AllFactionsIcon } from "@/config/faction-icons";
import type { FactionGroup } from "@/lib/collections/collection-view";
import { FactionIcon } from "./faction-icon";
import { UnitCard } from "./unit-card";

const ALL_FACTIONS = "__all";

function FactionSection({
  collectionId,
  group,
}: {
  collectionId: CollectionId;
  group: FactionGroup;
}) {
  const t = useTranslations("Collections");
  const name = group.faction ?? t("noFaction");
  const headingId = `faction-${group.key}`;
  // Approximate total of the group's cards (see FactionGroup.totals).
  const hasPoints = group.units.some((unit) => unit.points != null);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      {/* Big faction name doubles as the visual separator between groups. */}
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b-2 border-foreground/80 pb-2">
        <h2
          id={headingId}
          className="flex items-center gap-3 text-3xl font-bold tracking-tight uppercase sm:text-4xl"
        >
          <FactionIcon
            collectionId={collectionId}
            factionKey={group.key}
            className="size-8 shrink-0 sm:size-9"
          />
          {name}
        </h2>
        <div className="flex flex-col gap-0.5 sm:items-end">
          {hasPoints && (
            <p className="text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
              {t("approxPoints", { points: group.totals.totalPoints })}
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            {t("units", { count: group.totals.units })} ·{" "}
            {t("copies", { count: group.totals.copies })}
            {hasPoints && group.totals.unpricedUnits > 0 && (
              <> · {t("unpricedUnits", { count: group.totals.unpricedUnits })}</>
            )}
          </p>
        </div>
      </header>
      {/* items-start: expanding one card must not stretch its row neighbours. */}
      <ul className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {group.units.map((unit) => (
          <li key={unit.definition.id}>
            <UnitCard unit={unit} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const triggerClass =
  "h-auto min-h-10 shrink-0 justify-between gap-3 rounded-md px-3 py-2 text-start whitespace-nowrap after:hidden md:w-full md:whitespace-normal data-active:bg-accent data-active:text-accent-foreground";

/**
 * Factions as vertical "side tabs" (horizontal and scrollable on small
 * screens). "All factions" lists every group with its big heading as a
 * separator; picking a faction shows only that group.
 */
export function FactionBrowser({
  collectionId,
  groups,
}: {
  collectionId: CollectionId;
  groups: FactionGroup[];
}) {
  const t = useTranslations("Collections");
  const [selected, setSelected] = useState<string>(ALL_FACTIONS);

  // A search/filter may hide the selected faction - fall back to "all".
  const active = groups.some((group) => group.key === selected)
    ? selected
    : ALL_FACTIONS;
  const totalUnits = groups.reduce((sum, group) => sum + group.totals.units, 0);

  return (
    <Tabs
      orientation="vertical"
      value={active}
      onValueChange={(value) => setSelected(String(value))}
      className="gap-6 max-md:flex-col"
    >
      <TabsList
        variant="line"
        aria-label={t("factionsLabel")}
        className="h-fit items-stretch justify-start gap-1 max-md:w-full max-md:flex-row! max-md:overflow-x-auto md:sticky md:top-4 md:w-60 md:shrink-0"
      >
        <TabsTrigger value={ALL_FACTIONS} className={triggerClass}>
          <span className="flex items-center gap-2 text-base font-semibold">
            <AllFactionsIcon aria-hidden className="size-5 shrink-0" />
            {t("allFactions")}
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {totalUnits}
          </span>
        </TabsTrigger>
        {groups.map((group) => (
          <TabsTrigger key={group.key} value={group.key} className={triggerClass}>
            <span className="flex items-center gap-2 text-lg font-bold uppercase leading-tight tracking-tight">
              <FactionIcon
                collectionId={collectionId}
                factionKey={group.key}
                className="size-5 shrink-0"
              />
              {group.faction ?? t("noFaction")}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {group.totals.units}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value={ALL_FACTIONS} className="flex min-w-0 flex-col gap-10">
        {groups.map((group) => (
          <FactionSection
            key={group.key}
            collectionId={collectionId}
            group={group}
          />
        ))}
      </TabsContent>
      {groups.map((group) => (
        <TabsContent key={group.key} value={group.key} className="min-w-0">
          <FactionSection collectionId={collectionId} group={group} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
