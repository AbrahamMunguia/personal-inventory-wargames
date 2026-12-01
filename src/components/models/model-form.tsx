"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldContent, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORY_CONFIG, CATEGORY_ORDER } from "@/config/categories";
import { CUSTOM_SCALE_RATIO } from "@/config/scales";
import type { Category } from "@/lib/domain/types";
import type { ModelDefinitionInput } from "@/lib/domain/schemas";
import type { ModelDefinition } from "@/lib/domain/types";
import { ScaleFields } from "./category-fields/scale-fields";
import { WargamingFields } from "./category-fields/wargaming-fields";
import { FreestyleFields } from "./category-fields/freestyle-fields";

export interface ModelFormValues {
  name: string;
  category: Category;
  brand: string;
  scaleRatio: string;
  customScaleRatio: string;
  faction: string;
  points: string;
  squadSize: string;
  system: string;
  externalUnitId: string;
  externalUnitName: string;
  externalFactionName: string;
  technique: string;
}

const modelFormSchema = z
  .object({
    name: z.string().trim().min(1),
    category: z.enum(["scale", "wargaming", "freestyle"]),
    brand: z.string(),
    scaleRatio: z.string(),
    customScaleRatio: z.string(),
    faction: z.string(),
    points: z.string(),
    squadSize: z.string(),
    system: z.string(),
    externalUnitId: z.string(),
    externalUnitName: z.string(),
    externalFactionName: z.string(),
    technique: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.category === "scale") {
      const ratio =
        values.scaleRatio === CUSTOM_SCALE_RATIO
          ? values.customScaleRatio
          : values.scaleRatio;
      if (!ratio?.trim()) {
        ctx.addIssue({ code: "custom", path: ["scaleRatio"] });
      }
    }
  });

function emptyValues(): ModelFormValues {
  return {
    name: "",
    category: "scale",
    brand: "",
    scaleRatio: "",
    customScaleRatio: "",
    faction: "",
    points: "",
    squadSize: "",
    system: "",
    externalUnitId: "",
    externalUnitName: "",
    externalFactionName: "",
    technique: "",
  };
}

function valuesFromDefinition(definition: ModelDefinition): ModelFormValues {
  const base = { ...emptyValues(), name: definition.name, category: definition.category, brand: definition.brand ?? "" };
  if (definition.category === "scale") {
    const isCommon = definition.scale.scaleRatio !== CUSTOM_SCALE_RATIO;
    return {
      ...base,
      scaleRatio: definition.scale.scaleRatio,
      customScaleRatio: isCommon ? "" : definition.scale.scaleRatio,
    };
  }
  if (definition.category === "wargaming") {
    return {
      ...base,
      faction: definition.wargaming.faction ?? "",
      points: definition.wargaming.points?.toString() ?? "",
      squadSize: definition.wargaming.squadSize?.toString() ?? "",
      system: definition.wargaming.system ?? "",
      externalUnitId: definition.wargaming.externalUnitId ?? "",
      externalUnitName: definition.wargaming.externalUnitName ?? "",
      externalFactionName: definition.wargaming.externalFactionName ?? "",
    };
  }
  return { ...base, technique: definition.freestyle?.technique ?? "" };
}

function toModelDefinitionInput(values: ModelFormValues): ModelDefinitionInput {
  const common = { name: values.name.trim(), brand: values.brand.trim() || undefined };

  if (values.category === "scale") {
    const scaleRatio =
      values.scaleRatio === CUSTOM_SCALE_RATIO
        ? values.customScaleRatio.trim()
        : values.scaleRatio;
    return { ...common, category: "scale", scale: { scaleRatio } };
  }

  if (values.category === "wargaming") {
    return {
      ...common,
      category: "wargaming",
      wargaming: {
        faction: values.faction.trim() || undefined,
        points: values.points ? Number(values.points) : undefined,
        squadSize: values.squadSize ? Number(values.squadSize) : undefined,
        system: values.system.trim() || undefined,
        externalUnitId: values.externalUnitId.trim() || undefined,
        externalUnitName: values.externalUnitName.trim() || undefined,
        externalFactionName: values.externalFactionName.trim() || undefined,
      },
    };
  }

  return {
    ...common,
    category: "freestyle",
    freestyle: values.technique.trim() ? { technique: values.technique.trim() } : undefined,
  };
}

export function ModelForm({
  definition,
  onSubmit,
  submitting,
}: {
  definition?: ModelDefinition;
  onSubmit: (input: ModelDefinitionInput) => void | Promise<void>;
  submitting?: boolean;
}) {
  const t = useTranslations("ModelForm");
  const tCategories = useTranslations("Categories");
  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ModelFormValues>({
    resolver: zodResolver(modelFormSchema),
    defaultValues: definition ? valuesFromDefinition(definition) : emptyValues(),
  });

  const category = watch("category");

  function typedSetValue(name: keyof ModelFormValues, value: string) {
    setValue(name, value, { shouldDirty: true });
  }
  function typedWatch(name: keyof ModelFormValues) {
    return watch(name);
  }

  return (
    <form
      onSubmit={handleSubmit((values) => onSubmit(toModelDefinitionInput(values)))}
      className="flex flex-col gap-6"
    >
      <FieldGroup>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <Field data-invalid={Boolean(errors.name)}>
              <FieldContent>
                <FieldLabel htmlFor="name">{t("nameLabel")}</FieldLabel>
                <Input id="name" placeholder={t("namePlaceholder")} {...field} />
                <FieldError errors={[errors.name && { message: t("nameRequired") }]} />
              </FieldContent>
            </Field>
          )}
        />

        <Controller
          control={control}
          name="category"
          render={({ field }) => (
            <Field>
              <FieldContent>
                <FieldLabel htmlFor="category">{t("categoryLabel")}</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="category" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_ORDER.map((id) => (
                      <SelectItem key={id} value={id}>
                        {tCategories(`${CATEGORY_CONFIG[id].messageKey}.label`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldContent>
            </Field>
          )}
        />

        <Controller
          control={control}
          name="brand"
          render={({ field }) => (
            <Field>
              <FieldContent>
                <FieldLabel htmlFor="brand">{t("brandLabel")}</FieldLabel>
                <Input id="brand" placeholder={t("brandPlaceholder")} {...field} />
              </FieldContent>
            </Field>
          )}
        />

        {category === "scale" && <ScaleFields control={control} errors={errors} />}
        {category === "wargaming" && (
          <WargamingFields
            control={control}
            errors={errors}
            setValue={typedSetValue}
            watch={typedWatch}
          />
        )}
        {category === "freestyle" && (
          <FreestyleFields control={control} errors={errors} />
        )}
      </FieldGroup>

      <Button type="submit" disabled={submitting}>
        {definition ? t("submitUpdate") : t("submitCreate")}
      </Button>
    </form>
  );
}
