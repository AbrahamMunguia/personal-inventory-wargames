"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { ModelInstance } from "@/lib/domain/types";

/**
 * "Finished 3 Jan 2026" / "Started …" / "Added …" — the most relevant date
 * of a tracked copy for its current state.
 */
export function useInstanceDateLabel(): (instance: ModelInstance) => string {
  const t = useTranslations("Instance");
  const format = useFormatter();

  return (instance) =>
    instance.state === "finished" && instance.finishedAt
      ? t("finishedOn", { date: format.dateTime(new Date(instance.finishedAt), "medium") })
      : instance.state !== "unbuilt" && instance.state !== "finished" && instance.startedAt
        ? t("startedOn", { date: format.dateTime(new Date(instance.startedAt), "medium") })
        : t("createdOn", { date: format.dateTime(new Date(instance.createdAt), "medium") });
}
