"use client";

import { useTranslations } from "next-intl";
import { ChevronDownIcon, ImageIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useInstanceDateLabel } from "@/components/models/use-instance-date-label";
import { STATE_CONFIG, STATE_ORDER } from "@/config/states";
import type { CollectionUnit } from "@/lib/collections/collection-view";
import type { ModelInstance } from "@/lib/domain/types";

const cardClass = "h-full";

/**
 * One unit of a collection. With more than one tracked copy, the copies
 * badge becomes a toggle that slides open the list of individual copies.
 */
export function UnitCard({ unit }: { unit: CollectionUnit }) {
  const expandable = unit.copies > 1;

  if (!expandable) {
    return (
      <Card size="sm" className={cardClass}>
        <CardContent className="flex flex-col gap-3">
          <UnitSummary unit={unit} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Collapsible
      render={
        <Card
          size="sm"
          // An open card is outlined in the primary colour so it is obvious
          // which unit is expanded.
          className={`${cardClass} transition-shadow duration-300 data-open:ring-2 data-open:ring-primary/60`}
        />
      }
    >
      <CardContent className="flex flex-col gap-3">
        <UnitSummary unit={unit} expandable />
        <CopiesPanel unit={unit} />
      </CardContent>
    </Collapsible>
  );
}

function UnitSummary({
  unit,
  expandable = false,
}: {
  unit: CollectionUnit;
  expandable?: boolean;
}) {
  const t = useTranslations("Collections");
  const tStates = useTranslations("States");
  const percent = Math.round(unit.progress * 100);
  const { squadSize } = unit.definition.wargaming;
  const copiesLabel = t("copies", { count: unit.copies });

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold leading-tight">
          {unit.definition.name}
          {squadSize != null && squadSize > 1 && (
            <span className="ms-1.5 text-sm font-normal text-muted-foreground">
              ×{squadSize}
            </span>
          )}
        </h3>
        {expandable ? (
          <CollapsibleTrigger
            className="group/copies inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-4xl border border-transparent bg-secondary ps-2.5 pe-1.5 text-xs font-medium whitespace-nowrap text-secondary-foreground transition-colors duration-300 outline-none hover:bg-secondary/70 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-panel-open:bg-primary data-panel-open:text-primary-foreground"
          >
            {copiesLabel}
            <ChevronDownIcon
              aria-hidden
              className="size-3.5 transition-transform duration-300 group-data-panel-open/copies:rotate-180 motion-reduce:transition-none"
            />
          </CollapsibleTrigger>
        ) : (
          <Badge variant="secondary" className="shrink-0">
            {copiesLabel}
          </Badge>
        )}
      </div>

      {unit.points != null && (
        <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
          <span>{t("points", { points: unit.points })}</span>
          {unit.copies > 1 && (
            <span>{t("totalPoints", { points: unit.totalPoints })}</span>
          )}
        </p>
      )}

      <ul className="flex flex-wrap gap-1.5" aria-label={t("stateLabel")}>
        {STATE_ORDER.map((state) => (
          <li key={state}>
            <Badge
              variant={
                state === "finished" && unit.byState.finished > 0
                  ? "default"
                  : "outline"
              }
            >
              {tStates(STATE_CONFIG[state].messageKey)} {unit.byState[state]}
            </Badge>
          </li>
        ))}
      </ul>

      {unit.copies > 0 && (
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={t("progress", {
            finished: unit.byState.finished,
            copies: unit.copies,
          })}
          className="h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </>
  );
}

function CopiesPanel({ unit }: { unit: CollectionUnit }) {
  const t = useTranslations("Collections");

  return (
    // -mt-3 / pt-3 cancel the card's gap so the height animates from a true 0.
    <CollapsibleContent className="-mt-3">
      <div className="pt-3">
        <ol
          aria-label={t("copiesListLabel", { name: unit.definition.name })}
          className="flex flex-col gap-1.5 border-t border-dashed border-border pt-3"
        >
          {unit.instances.map((instance, index) => (
            <CopyRow key={instance.id} instance={instance} number={index + 1} />
          ))}
        </ol>
      </div>
    </CollapsibleContent>
  );
}

function CopyRow({
  instance,
  number,
}: {
  instance: ModelInstance;
  number: number;
}) {
  const t = useTranslations("Collections");
  const tInstance = useTranslations("Instance");
  const tStates = useTranslations("States");
  const dateLabel = useInstanceDateLabel()(instance);

  return (
    <li
      className="flex animate-in items-center gap-3 rounded-lg bg-muted/60 px-2.5 py-2 duration-300 fade-in-0 slide-in-from-top-1 fill-mode-backwards motion-reduce:animate-none"
      // Small stagger so the copies cascade in.
      style={{ animationDelay: `${Math.min(number - 1, 8) * 40}ms` }}
    >
      <span className="w-14 shrink-0 text-xs font-semibold text-muted-foreground tabular-nums">
        {t("copyNumber", { number })}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm">{dateLabel}</span>
        {instance.description && (
          <span className="truncate text-xs text-muted-foreground">
            {instance.description}
          </span>
        )}
      </div>
      {instance.evidenceImage && (
        <ImageIcon
          role="img"
          aria-label={tInstance("hasImage")}
          className="size-4 shrink-0 text-muted-foreground"
        />
      )}
      <Badge
        variant={instance.state === "finished" ? "default" : "outline"}
        className="shrink-0"
      >
        {tStates(STATE_CONFIG[instance.state].messageKey)}
      </Badge>
    </li>
  );
}
