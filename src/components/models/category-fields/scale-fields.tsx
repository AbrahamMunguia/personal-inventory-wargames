"use client";

import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { useTranslations } from "next-intl";
import {
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COMMON_SCALE_RATIOS, CUSTOM_SCALE_RATIO } from "@/config/scales";
import type { ModelFormValues } from "../model-form";

export function ScaleFields({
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
      name="scaleRatio"
      render={({ field }) => (
        <>
          <Field data-invalid={Boolean(errors.scaleRatio)}>
            <FieldContent>
              <FieldLabel htmlFor="scaleRatio">{t("scaleRatioLabel")}</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="scaleRatio" className="w-full">
                  <SelectValue placeholder={t("scaleRatioLabel")} />
                </SelectTrigger>
                <SelectContent>
                  {COMMON_SCALE_RATIOS.map((ratio) => (
                    <SelectItem key={ratio} value={ratio}>
                      {ratio}
                    </SelectItem>
                  ))}
                  <SelectItem value={CUSTOM_SCALE_RATIO}>
                    {t("customScaleOption")}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FieldError
                errors={[errors.scaleRatio && { message: t("scaleRatioRequired") }]}
              />
            </FieldContent>
          </Field>

          {field.value === CUSTOM_SCALE_RATIO && (
            <Controller
              control={control}
              name="customScaleRatio"
              render={({ field: customField }) => (
                <Field data-invalid={Boolean(errors.customScaleRatio)}>
                  <FieldContent>
                    <FieldLabel htmlFor="customScaleRatio">
                      {t("customScaleLabel")}
                    </FieldLabel>
                    <Input
                      id="customScaleRatio"
                      placeholder={t("customScalePlaceholder")}
                      {...customField}
                    />
                    <FieldError errors={[errors.customScaleRatio]} />
                  </FieldContent>
                </Field>
              )}
            />
          )}
        </>
      )}
    />
  );
}
