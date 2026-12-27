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
        const changes =
          result.createdDefinitions +
          result.createdInstances +
          result.advancedInstances +
          result.movedInstances +
          result.repricedDefinitions;
        if (cancelled || changes === 0) return;
        queryClient.invalidateQueries({ queryKey: ["modelDefinitions"] });
        queryClient.invalidateQueries({ queryKey: ["modelInstances"] });
        if (result.createdInstances > 0) {
          toast.success(t("seeded", { copies: result.createdInstances }));
        }
        if (result.advancedInstances > 0) {
          toast.success(t("advanced", { copies: result.advancedInstances }));
        }
        if (result.movedInstances > 0) {
          toast.success(t("moved", { copies: result.movedInstances }));
        }
        if (result.repricedDefinitions > 0) {
          toast.success(t("repriced", { models: result.repricedDefinitions }));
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
