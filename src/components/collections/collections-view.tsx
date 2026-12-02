"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  COLLECTIONS,
  DEFAULT_COLLECTION_ID,
  type CollectionConfig,
  type CollectionId,
} from "@/config/collections";
import {
  buildCollectionView,
  countUnitsByCollection,
  DEFAULT_FILTERS,
  type CollectionFilters,
  type WargamingDefinition,
} from "@/lib/collections/collection-view";
import type { ModelDefinition, ModelInstance } from "@/lib/domain/types";
import { useModelDefinitions, useModelInstances } from "@/lib/query/hooks";
import { useUnitPointsResolver } from "@/lib/wargaming/use-unit-points";
import { CollectionToolbar } from "./collection-toolbar";
import { FactionBrowser } from "./faction-browser";

function CollectionPanel({
  collection,
  definitions,
  instances,
  filters,
  countFinished,
  onClearFilters,
}: {
  collection: CollectionConfig;
  definitions: ModelDefinition[];
  instances: ModelInstance[];
  filters: CollectionFilters;
  countFinished: boolean;
  onClearFilters: () => void;
}) {
  const t = useTranslations("Collections");
  const points = useUnitPointsResolver(collection.pointsSource === "40kdc");
  const { resolver } = points;
  const datasetPoints = useMemo(
    () =>
      resolver &&
      ((definition: WargamingDefinition) =>
        resolver.resolve({
          name: definition.name,
          faction: definition.wargaming.faction,
          squadSize: definition.wargaming.squadSize,
          externalUnitId: definition.wargaming.externalUnitId,
        })),
    [resolver],
  );
  const view = useMemo(
    () =>
      buildCollectionView(
        definitions,
        instances,
        collection.id as CollectionId,
        filters,
        { datasetPoints, countFinished },
      ),
    [definitions, instances, collection.id, filters, datasetPoints, countFinished],
  );

  if (view.total === 0) {
    return (
      <p className="max-w-prose text-muted-foreground">
        {t("empty", { system: collection.system })}
      </p>
    );
  }

  const visible = view.groups.reduce((sum, group) => sum + group.totals.units, 0);
  if (visible === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-muted-foreground">{t("noResults")}</p>
        <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
          {t("clearFilters")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {t("showing", { visible, total: view.total })}
      </p>
      {points.isLoading && (
        <p className="text-sm text-muted-foreground" role="status">
          {t("pointsLoading")}
        </p>
      )}
      {points.isError && (
        <p className="text-sm text-destructive" role="status">
          {t("pointsLoadError")}
        </p>
      )}
      {resolver?.edition && (
        <p className="max-w-prose text-xs text-muted-foreground">
          {t("pointsInfo", {
            edition: resolver.edition.edition,
            date: resolver.edition.effectiveDate,
          })}
        </p>
      )}
      {/* Remount per collection so the faction selection resets. */}
      <FactionBrowser
        key={collection.id}
        collectionId={collection.id as CollectionId}
        groups={view.groups}
      />
    </div>
  );
}

export function CollectionsView() {
  const t = useTranslations("Collections");
  const { data: definitions = [] } = useModelDefinitions();
  const { data: instances = [] } = useModelInstances();
  const [collectionId, setCollectionId] =
    useState<CollectionId>(DEFAULT_COLLECTION_ID);
  const [filters, setFilters] = useState<CollectionFilters>(DEFAULT_FILTERS);
  const [countFinished, setCountFinished] = useState(true);

  const counts = useMemo(() => countUnitsByCollection(definitions), [definitions]);

  return (
    <Tabs
      value={collectionId}
      onValueChange={(value) => setCollectionId(value as CollectionId)}
      className="gap-6"
    >
      <TabsList
        aria-label={t("gamesLabel")}
        className="h-auto! w-full flex-wrap justify-start sm:w-fit"
      >
        {COLLECTIONS.map((collection) => (
          <TabsTrigger
            key={collection.id}
            value={collection.id}
            className="h-9 flex-none px-3 text-sm sm:text-base"
          >
            <collection.icon aria-hidden />
            {collection.label}
            <Badge variant="secondary" className="tabular-nums">
              {counts[collection.id]}
            </Badge>
          </TabsTrigger>
        ))}
      </TabsList>

      <CollectionToolbar
        filters={filters}
        onChange={setFilters}
        countFinished={countFinished}
        onCountFinishedChange={setCountFinished}
      />

      {COLLECTIONS.map((collection) => (
        <TabsContent key={collection.id} value={collection.id}>
          <CollectionPanel
            collection={collection}
            definitions={definitions}
            instances={instances}
            filters={filters}
            countFinished={countFinished}
            onClearFilters={() => setFilters(DEFAULT_FILTERS)}
          />
        </TabsContent>
      ))}
    </Tabs>
  );
}
