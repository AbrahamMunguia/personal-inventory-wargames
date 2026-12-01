"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useCreateModelDefinition,
  useModelDefinitions,
  useUpdateModelDefinition,
} from "@/lib/query/hooks";
import { ModelForm } from "@/components/models/model-form";
import { ModelDefinitionCard } from "@/components/models/model-definition-card";
import { ExportInventoryButton } from "@/components/inventory/export-inventory-button";
import type { ModelDefinition } from "@/lib/domain/types";
import type { ModelDefinitionInput } from "@/lib/domain/schemas";

export default function BacklogPage() {
  const t = useTranslations("Backlog");
  const tForm = useTranslations("ModelForm");
  const { data: definitions = [] } = useModelDefinitions();
  const createDefinition = useCreateModelDefinition();
  const updateDefinition = useUpdateModelDefinition();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ModelDefinition | undefined>();

  function openCreate() {
    setEditing(undefined);
    setDialogOpen(true);
  }

  function openEdit(definition: ModelDefinition) {
    setEditing(definition);
    setDialogOpen(true);
  }

  async function handleSubmit(input: ModelDefinitionInput) {
    try {
      if (editing) {
        await updateDefinition.mutateAsync({ id: editing.id, input });
      } else {
        await createDefinition.mutateAsync(input);
      }
      setDialogOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <div className="flex flex-wrap gap-2">
          <ExportInventoryButton />
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <Button onClick={openCreate}>{t("addModel")}</Button>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>
                  {editing ? tForm("editTitle") : tForm("createTitle")}
                </DialogTitle>
              </DialogHeader>
              <ModelForm
                definition={editing}
                submitting={createDefinition.isPending || updateDefinition.isPending}
                onSubmit={handleSubmit}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {definitions.length === 0 ? (
        <p className="text-muted-foreground">{t("empty")}</p>
      ) : (
        <div className="grid gap-4">
          {definitions.map((definition) => (
            <ModelDefinitionCard
              key={definition.id}
              definition={definition}
              onEdit={openEdit}
            />
          ))}
        </div>
      )}
    </div>
  );
}
