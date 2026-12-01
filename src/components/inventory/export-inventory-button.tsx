"use client";

import { useTranslations } from "next-intl";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useModelDefinitions, useModelInstances } from "@/lib/query/hooks";
import { buildInventoryFile } from "@/lib/seed/inventory-file";

export const INVENTORY_EXPORT_FILENAME = "inventory.json";

/** Downloads the current browser inventory in the inventory.json format. */
export function ExportInventoryButton() {
  const t = useTranslations("Inventory");
  const { data: definitions = [] } = useModelDefinitions();
  const { data: instances = [] } = useModelInstances();

  function handleExport() {
    const file = buildInventoryFile(definitions, instances);
    const blob = new Blob([`${JSON.stringify(file, null, 2)}\n`], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = INVENTORY_EXPORT_FILENAME;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(t("exported"));
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleExport}
      disabled={definitions.length === 0}
      title={t("exportHint")}
    >
      <Download aria-hidden="true" />
      {t("exportButton")}
    </Button>
  );
}
