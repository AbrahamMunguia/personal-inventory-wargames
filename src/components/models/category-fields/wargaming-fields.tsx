"use client";

import { useEffect, useState } from "react";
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
  isFortyKdcLookupEnabled,
  searchWargamingUnits,
  type WargamingUnitSuggestion,
} from "@/lib/wargaming/unit-lookup";
import { COLLECTIONS } from "@/config/collections";
import type { ModelFormValues } from "../model-form";

const KNOWN_SYSTEMS_LIST_ID = "known-game-systems";

/** Debounce-free async search: stale responses are dropped via `cancelled`. */
function useUnitSuggestions(query: string): WargamingUnitSuggestion[] {
  const [result, setResult] = useState<{
    query: string;
    units: WargamingUnitSuggestion[];
  }>({ query: "", units: [] });

  useEffect(() => {
    let cancelled = false;
    searchWargamingUnits(query).then((units) => {
      if (!cancelled) setResult({ query, units });
    });
    return () => {
      cancelled = true;
    };
  }, [query]);

  return result.query === query ? result.units : [];
}

function UnitLookupField({
  setValue,
  watch,
}: {
  setValue: (name: keyof ModelFormValues, value: string) => void;
  watch: (name: keyof ModelFormValues) => string | undefined;
}) {
  const t = useTranslations("ModelForm");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const suggestions = useUnitSuggestions(query);
  const externalUnitName = watch("externalUnitName");

  function applySuggestion(unit: WargamingUnitSuggestion) {
    setValue("externalUnitId", unit.id);
    setValue("externalUnitName", unit.name);
    setValue("externalFactionName", unit.factionName ?? "");
    if (unit.factionName && !watch("faction")) {
      setValue("faction", unit.factionName);
    }
    if (unit.suggestedPoints != null) {
      setValue("points", String(unit.suggestedPoints));
    }
    if (unit.suggestedSquadSize != null) {
      setValue("squadSize", String(unit.suggestedSquadSize));
    }
    setOpen(false);
  }

  return (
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
        <p className="text-xs text-muted-foreground">{t("unitLookupDisclaimer")}</p>
      </FieldContent>
    </Field>
  );
}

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

  return (
    <FieldGroup>
      {isFortyKdcLookupEnabled() && (
        <UnitLookupField setValue={setValue} watch={watch} />
      )}

      <Controller
        control={control}
        name="faction"
        render={({ field }) => (
          <Field>
            <FieldContent>
              <FieldLabel htmlFor="faction">{t("factionLabel")}</FieldLabel>
              <Input id="faction" placeholder={t("factionPlaceholder")} {...field} />
            </FieldContent>
          </Field>
        )}
      />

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
              <Input
                id="system"
                placeholder={t("systemPlaceholder")}
                list={KNOWN_SYSTEMS_LIST_ID}
                aria-describedby="system-help"
                {...field}
              />
              <datalist id={KNOWN_SYSTEMS_LIST_ID}>
                {COLLECTIONS.map((collection) => (
                  <option key={collection.id} value={collection.system} />
                ))}
              </datalist>
              <p id="system-help" className="text-sm text-muted-foreground">
                {t("systemHelp")}
              </p>
              <FieldError errors={[errors.system]} />
            </FieldContent>
          </Field>
        )}
      />
    </FieldGroup>
  );
}
