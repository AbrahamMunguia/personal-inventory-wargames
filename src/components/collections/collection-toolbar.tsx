"use client";

import { useTranslations } from "next-intl";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { STATE_CONFIG, STATE_ORDER } from "@/config/states";
import {
  defaultDirectionFor,
  SORT_FIELDS,
  type CollectionFilters,
  type SortField,
  type StateFilter,
} from "@/lib/collections/collection-view";

const SORT_MESSAGE_KEYS: Record<SortField, string> = {
  name: "sortName",
  copies: "sortCopies",
  points: "sortPoints",
  totalPoints: "sortTotalPoints",
  progress: "sortProgress",
};

export function CollectionToolbar({
  filters,
  onChange,
  countFinished,
  onCountFinishedChange,
}: {
  filters: CollectionFilters;
  onChange: (filters: CollectionFilters) => void;
  /** Whether finished copies add to the points totals. */
  countFinished: boolean;
  onCountFinishedChange: (countFinished: boolean) => void;
}) {
  const t = useTranslations("Collections");
  const tStates = useTranslations("States");

  const stateItems: Record<StateFilter, string> = {
    all: t("allStates"),
    ...Object.fromEntries(
      STATE_ORDER.map((state) => [state, tStates(STATE_CONFIG[state].messageKey)]),
    ),
  } as Record<StateFilter, string>;

  const sortItems = Object.fromEntries(
    SORT_FIELDS.map((field) => [field, t(SORT_MESSAGE_KEYS[field])]),
  ) as Record<SortField, string>;

  const ascending = filters.sort.direction === "asc";
  const directionLabel = ascending ? t("sortAscending") : t("sortDescending");

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="flex flex-1 flex-col gap-1.5 sm:min-w-60">
        <Label htmlFor="collection-search">{t("searchLabel")}</Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="collection-search"
            type="search"
            value={filters.query}
            placeholder={t("searchPlaceholder")}
            onChange={(event) =>
              onChange({ ...filters, query: event.target.value })
            }
            className="ps-8"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="collection-state">{t("stateLabel")}</Label>
        <Select
          items={stateItems}
          value={filters.state}
          onValueChange={(value) =>
            value && onChange({ ...filters, state: value as StateFilter })
          }
        >
          <SelectTrigger id="collection-state" className="w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(stateItems).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="collection-sort">{t("sortLabel")}</Label>
        <div className="flex gap-1.5">
          <Select
            items={sortItems}
            value={filters.sort.field}
            onValueChange={(value) => {
              if (!value) return;
              const field = value as SortField;
              onChange({
                ...filters,
                sort: { field, direction: defaultDirectionFor(field) },
              });
            }}
          >
            <SelectTrigger id="collection-sort" className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_FIELDS.map((field) => (
                <SelectItem key={field} value={field}>
                  {sortItems[field]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={directionLabel}
            title={directionLabel}
            onClick={() =>
              onChange({
                ...filters,
                sort: {
                  ...filters.sort,
                  direction: ascending ? "desc" : "asc",
                },
              })
            }
          >
            {ascending ? (
              <ArrowUpNarrowWide aria-hidden="true" />
            ) : (
              <ArrowDownWideNarrow aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {/* sm:h-8 lines the switch up with the selects' row. */}
      <Label className="cursor-pointer font-normal sm:h-8">
        <Switch
          checked={countFinished}
          onCheckedChange={(checked) => onCountFinishedChange(checked)}
        />
        {t("countFinished")}
      </Label>
    </div>
  );
}
