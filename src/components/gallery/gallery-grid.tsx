"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_CONFIG } from "@/config/categories";
import {
  useEvidenceImageUrl,
  useModelDefinitions,
  useModelInstances,
} from "@/lib/query/hooks";
import type { ModelDefinition, ModelInstance } from "@/lib/domain/types";

function GalleryTile({
  instance,
  definition,
}: {
  instance: ModelInstance;
  definition: ModelDefinition;
}) {
  const tCategories = useTranslations("Categories");
  const imageUrl = useEvidenceImageUrl(instance.evidenceImage?.blobKey);

  return (
    <Card className="overflow-hidden py-0">
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt={definition.name} className="aspect-square w-full object-cover" />
      )}
      <CardContent className="flex flex-col gap-1 p-3">
        <span className="font-medium">{definition.name}</span>
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            {tCategories(`${CATEGORY_CONFIG[definition.category].messageKey}.label`)}
          </Badge>
        </div>
        {instance.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {instance.description}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function GalleryGrid() {
  const t = useTranslations("Gallery");
  const { data: instances = [] } = useModelInstances({ state: "finished" });
  const { data: definitions = [] } = useModelDefinitions();

  const definitionById = useMemo(() => {
    const map = new Map<string, ModelDefinition>();
    for (const definition of definitions) map.set(definition.id, definition);
    return map;
  }, [definitions]);

  const tiles = instances.filter((instance) => instance.evidenceImage);

  if (tiles.length === 0) {
    return <p className="text-muted-foreground">{t("empty")}</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {tiles.map((instance) => {
        const definition = definitionById.get(instance.modelDefinitionId);
        if (!definition) return null;
        return (
          <GalleryTile key={instance.id} instance={instance} definition={definition} />
        );
      })}
    </div>
  );
}
