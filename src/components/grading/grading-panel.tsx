"use client";

import { useState } from "react";
import { useTranslations, useFormatter } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldContent, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ImageUpload } from "@/components/models/image-upload";
import { AiAnalysisResult } from "./ai-analysis-result";
import { specSummary } from "@/lib/domain/spec-summary";
import {
  useGenerateAiAnalysis,
  useModelDefinitions,
  useModelInstances,
  useUpdateInstanceDescription,
} from "@/lib/query/hooks";

function DescriptionEditor({
  instanceId,
  initialDescription,
}: {
  instanceId: string;
  initialDescription: string;
}) {
  const t = useTranslations("Grading");
  const [value, setValue] = useState(initialDescription);
  const updateDescription = useUpdateInstanceDescription();

  return (
    <Field>
      <FieldContent>
        <FieldLabel htmlFor="description">{t("descriptionLabel")}</FieldLabel>
        <Textarea
          id="description"
          placeholder={t("descriptionPlaceholder")}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          rows={5}
        />
      </FieldContent>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={updateDescription.isPending || value === initialDescription}
        onClick={() =>
          updateDescription.mutate(
            { id: instanceId, description: value },
            { onError: (error) => toast.error(error.message) },
          )
        }
      >
        {t("saveDescription")}
      </Button>
    </Field>
  );
}

export function GradingPanel() {
  const t = useTranslations("Grading");
  const tForm = useTranslations("ModelForm");
  const format = useFormatter();
  const { data: finishedInstances = [] } = useModelInstances({ state: "finished" });
  const { data: definitions = [] } = useModelDefinitions();
  const generateAnalysis = useGenerateAiAnalysis();

  const [selectedId, setSelectedId] = useState<string>();

  if (finishedInstances.length === 0) {
    return <p className="text-muted-foreground">{t("noFinished")}</p>;
  }

  const instance =
    finishedInstances.find((i) => i.id === selectedId) ?? finishedInstances[0];
  const definition = definitions.find((d) => d.id === instance.modelDefinitionId);

  return (
    <div className="flex flex-col gap-6">
      <Field>
        <FieldContent>
          <FieldLabel htmlFor="instance-select">{t("pickInstance")}</FieldLabel>
          <Select
            value={instance.id}
            onValueChange={(value) => {
              if (value) setSelectedId(value);
            }}
          >
            <SelectTrigger id="instance-select" className="w-full sm:w-80">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {finishedInstances.map((candidate) => {
                const candidateDefinition = definitions.find(
                  (d) => d.id === candidate.modelDefinitionId,
                );
                const label = candidateDefinition?.name ?? candidate.id;
                const dateLabel = candidate.finishedAt
                  ? format.dateTime(new Date(candidate.finishedAt), "medium")
                  : undefined;
                return (
                  <SelectItem key={candidate.id} value={candidate.id}>
                    {dateLabel ? `${label} — ${dateLabel}` : label}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </FieldContent>
      </Field>

      {definition && (
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">{t("specificationTitle")}</h2>
          <p className="text-sm text-muted-foreground">
            {specSummary(definition, tForm)}
          </p>
        </div>
      )}

      <ImageUpload instance={instance} />

      <DescriptionEditor
        key={instance.id}
        instanceId={instance.id}
        initialDescription={instance.description ?? ""}
      />

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">{t("analysisTitle")}</h2>
        {instance.aiAnalysis ? (
          <AiAnalysisResult analysis={instance.aiAnalysis} />
        ) : (
          <p className="text-sm text-muted-foreground">{t("noAnalysisYet")}</p>
        )}
        <Button
          type="button"
          size="sm"
          disabled={generateAnalysis.isPending}
          onClick={() =>
            generateAnalysis.mutate(instance.id, {
              onError: (error) => toast.error(error.message),
            })
          }
        >
          {generateAnalysis.isPending ? t("generating") : t("generate")}
        </Button>
      </div>
    </div>
  );
}
