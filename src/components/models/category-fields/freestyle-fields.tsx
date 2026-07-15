"use client";

import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Field, FieldContent, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ModelFormValues } from "../model-form";

export function FreestyleFields({
  control,
  errors,
}: {
  control: Control<ModelFormValues>;
  errors: FieldErrors<ModelFormValues>;
}) {
  const t = useTranslations("ModelForm");

  return (
    <Controller
      control={control}
      name="technique"
      render={({ field }) => (
        <Field data-invalid={Boolean(errors.technique)}>
          <FieldContent>
            <FieldLabel htmlFor="technique">{t("techniqueLabel")}</FieldLabel>
            <Input
              id="technique"
              placeholder={t("techniquePlaceholder")}
              {...field}
            />
            <FieldError errors={[errors.technique]} />
          </FieldContent>
        </Field>
      )}
    />
  );
}
