"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useCreateModelInstance,
  useDeleteModelDefinition,
  useModelInstances,
} from "@/lib/query/hooks";
import { CATEGORY_CONFIG } from "@/config/categories";
import { specSummary } from "@/lib/domain/spec-summary";
import type { ModelDefinition } from "@/lib/domain/types";
import { InstanceCard } from "./instance-card";

export function ModelDefinitionCard({
  definition,
  onEdit,
}: {
  definition: ModelDefinition;
  onEdit: (definition: ModelDefinition) => void;
}) {
  const t = useTranslations("Backlog");
  const tForm = useTranslations("ModelForm");
  const tCategories = useTranslations("Categories");
  const { data: instances = [] } = useModelInstances({
    modelDefinitionId: definition.id,
  });
  const createInstance = useCreateModelInstance();
  const deleteDefinition = useDeleteModelDefinition();

  const summary = specSummary(definition, tForm);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle>{definition.name}</CardTitle>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="outline">
              {tCategories(`${CATEGORY_CONFIG[definition.category].messageKey}.label`)}
            </Badge>
            {definition.brand && <span>{definition.brand}</span>}
            {summary && <span>{summary}</span>}
          </div>
        </div>
        {/* Stacked on very narrow cards, where side by side they overflow. */}
        <div className="flex flex-col items-end gap-2 @2xs/card-header:flex-row">
          <Button variant="ghost" size="sm" onClick={() => onEdit(definition)}>
            {tForm("editTitle")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={instances.length > 0 || deleteDefinition.isPending}
            title={instances.length > 0 ? t("confirmDelete") : undefined}
            onClick={() =>
              deleteDefinition.mutate(definition.id, {
                onError: (error) => toast.error(error.message),
              })
            }
          >
            {t("deleteModel")}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={createInstance.isPending}
            onClick={() =>
              createInstance.mutate({
                modelDefinitionId: definition.id,
                initialState: "unbuilt",
              })
            }
          >
            {t("addInstance")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={createInstance.isPending}
            onClick={() =>
              createInstance.mutate({
                modelDefinitionId: definition.id,
                initialState: "painting",
              })
            }
          >
            {t("startPainting")}
          </Button>
        </div>

        <p className="text-sm font-medium text-muted-foreground">
          {t("instancesTitle")}
        </p>
        {instances.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noInstances")}</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {instances.map((instance) => (
              <InstanceCard key={instance.id} instance={instance} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
