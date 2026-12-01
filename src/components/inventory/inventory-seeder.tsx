"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { runInventorySeed } from "@/lib/seed/run-seed";

/**
 * Invisible: on first render, preloads src/data/inventory.json into
 * IndexedDB and refreshes the model queries if anything was added.
 */
export function InventorySeeder() {
  const t = useTranslations("Inventory");
  const queryClient = useQueryClient();

  useEffect(() => {
    let cancelled = false;
    runInventorySeed()
      .then((result) => {
        if (cancelled || result.createdInstances + result.createdDefinitions === 0) {
          return;
        }
        queryClient.invalidateQueries({ queryKey: ["modelDefinitions"] });
        queryClient.invalidateQueries({ queryKey: ["modelInstances"] });
        if (result.createdInstances > 0) {
          toast.success(t("seeded", { copies: result.createdInstances }));
        }
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) toast.error(t("loadError"));
      });
    return () => {
      cancelled = true;
    };
  }, [queryClient, t]);

  return null;
}
