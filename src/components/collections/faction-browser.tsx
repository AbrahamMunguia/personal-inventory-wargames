"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { FactionGroup } from "@/lib/collections/collection-view";
import { UnitCard } from "./unit-card";

const ALL_FACTIONS = "__all";

function FactionSection({ group }: { group: FactionGroup }) {
  const t = useTranslations("Collections");
  const name = group.faction ?? t("noFaction");
  const headingId = `faction-${group.key}`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      {/* Big faction name doubles as the visual separator between groups. */}
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b-2 border-foreground/80 pb-2">
        <h2
          id={headingId}
          className="text-3xl font-bold tracking-tight uppercase sm:text-4xl"
        >
          {name}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t("units", { count: group.totals.units })} ·{" "}
          {t("copies", { count: group.totals.copies })}
          {group.totals.totalPoints > 0 && (
            <> · {t("totalPoints", { points: group.totals.totalPoints })}</>
          )}
        </p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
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
export function FactionBrowser({ groups }: { groups: FactionGroup[] }) {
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
        className="h-fit items-stretch gap-1 max-md:w-full max-md:flex-row! max-md:overflow-x-auto md:sticky md:top-4 md:w-60 md:shrink-0"
      >
        <TabsTrigger value={ALL_FACTIONS} className={triggerClass}>
          <span className="text-base font-semibold">{t("allFactions")}</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {totalUnits}
          </span>
        </TabsTrigger>
        {groups.map((group) => (
          <TabsTrigger key={group.key} value={group.key} className={triggerClass}>
            <span className="text-lg font-bold uppercase leading-tight tracking-tight">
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
          <FactionSection key={group.key} group={group} />
        ))}
      </TabsContent>
      {groups.map((group) => (
        <TabsContent key={group.key} value={group.key} className="min-w-0">
          <FactionSection group={group} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
