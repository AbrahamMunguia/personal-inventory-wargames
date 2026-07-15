"use client";

import { useMemo, useState } from "react";
import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Field, FieldContent, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  searchWargamingUnits,
  type WargamingUnitSuggestion,
} from "@/lib/wargaming/unit-lookup";
import type { ModelFormValues } from "../model-form";

export function WargamingFields({
  control,
  errors,
  setValue,
  watch,
}: {
  control: Control<ModelFormValues>;
  errors: FieldErrors<ModelFormValues>;
  setValue: (name: keyof ModelFormValues, value: string) => void;
  watch: (name: keyof ModelFormValues) => string | undefined;
}) {
  const t = useTranslations("ModelForm");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const suggestions = useMemo(() => searchWargamingUnits(query), [query]);
  const externalUnitName = watch("externalUnitName");

  function applySuggestion(unit: WargamingUnitSuggestion) {
    setValue("externalUnitId", unit.id);
    setValue("externalUnitName", unit.name);
    setValue("externalFactionName", unit.factionName ?? "");
    if (unit.suggestedPoints != null) {
      setValue("points", String(unit.suggestedPoints));
    }
    if (unit.suggestedSquadSize != null) {
      setValue("squadSize", String(unit.suggestedSquadSize));
    }
    setOpen(false);
  }

  return (
    <FieldGroup>
      <Field>
        <FieldContent>
          <FieldLabel>{t("unitLookupLabel")}</FieldLabel>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start font-normal"
                />
              }
            >
              {externalUnitName || t("unitLookupPlaceholder")}
            </PopoverTrigger>
            <PopoverContent className="w-[--anchor-width] min-w-72 p-0">
              <Command shouldFilter={false}>
                <CommandInput
                  value={query}
                  onValueChange={setQuery}
                  placeholder={t("unitLookupPlaceholder")}
                />
                <CommandList>
                  <CommandEmpty>{t("unitLookupNoResults")}</CommandEmpty>
                  <CommandGroup>
                    {suggestions.map((unit) => (
                      <CommandItem
                        key={unit.id}
                        value={unit.id}
                        onSelect={() => applySuggestion(unit)}
                      >
                        <span className="flex flex-col">
                          <span>{unit.name}</span>
                          {unit.factionName && (
                            <span className="text-xs text-muted-foreground">
                              {unit.factionName}
                            </span>
                          )}
                        </span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <p className="text-sm text-muted-foreground">{t("unitLookupHelp")}</p>
        </FieldContent>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Controller
          control={control}
          name="points"
          render={({ field }) => (
            <Field data-invalid={Boolean(errors.points)}>
              <FieldContent>
                <FieldLabel htmlFor="points">{t("pointsLabel")}</FieldLabel>
                <Input id="points" type="number" min={0} inputMode="numeric" {...field} />
                <FieldError errors={[errors.points]} />
              </FieldContent>
            </Field>
          )}
        />
        <Controller
          control={control}
          name="squadSize"
          render={({ field }) => (
            <Field data-invalid={Boolean(errors.squadSize)}>
              <FieldContent>
                <FieldLabel htmlFor="squadSize">{t("squadSizeLabel")}</FieldLabel>
                <Input id="squadSize" type="number" min={1} inputMode="numeric" {...field} />
                <FieldError errors={[errors.squadSize]} />
              </FieldContent>
            </Field>
          )}
        />
      </div>

      <Controller
        control={control}
        name="system"
        render={({ field }) => (
          <Field data-invalid={Boolean(errors.system)}>
            <FieldContent>
              <FieldLabel htmlFor="system">{t("systemLabel")}</FieldLabel>
              <Input id="system" placeholder={t("systemPlaceholder")} {...field} />
              <FieldError errors={[errors.system]} />
            </FieldContent>
          </Field>
        )}
      />
    </FieldGroup>
  );
}
