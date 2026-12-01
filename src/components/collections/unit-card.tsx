"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { STATE_CONFIG, STATE_ORDER } from "@/config/states";
import type { CollectionUnit } from "@/lib/collections/collection-view";

export function UnitCard({ unit }: { unit: CollectionUnit }) {
  const t = useTranslations("Collections");
  const tStates = useTranslations("States");
  const percent = Math.round(unit.progress * 100);
  const { squadSize } = unit.definition.wargaming;

  return (
    <Card size="sm" className="h-full">
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold leading-tight">
            {unit.definition.name}
            {squadSize != null && squadSize > 1 && (
              <span className="ms-1.5 text-sm font-normal text-muted-foreground">
                ×{squadSize}
              </span>
            )}
          </h3>
          <Badge variant="secondary" className="shrink-0">
            {t("copies", { count: unit.copies })}
          </Badge>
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
      </CardContent>
    </Card>
  );
}
