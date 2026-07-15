"use client";

import { useTranslations, useFormatter } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ImageIcon } from "lucide-react";
import type { ModelInstance } from "@/lib/domain/types";
import { STATE_CONFIG } from "@/config/states";

export function InstanceCard({ instance }: { instance: ModelInstance }) {
  const t = useTranslations("Instance");
  const tStates = useTranslations("States");
  const format = useFormatter();

  const dateLabel =
    instance.state === "finished" && instance.finishedAt
      ? t("finishedOn", { date: format.dateTime(new Date(instance.finishedAt), "medium") })
      : instance.state === "ongoing" && instance.startedAt
        ? t("startedOn", { date: format.dateTime(new Date(instance.startedAt), "medium") })
        : t("createdOn", { date: format.dateTime(new Date(instance.createdAt), "medium") });

  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-3 py-3">
        <div className="flex flex-col gap-1">
          <Badge variant={instance.state === "finished" ? "default" : "secondary"}>
            {tStates(STATE_CONFIG[instance.state].messageKey)}
          </Badge>
          <span className="text-sm text-muted-foreground">{dateLabel}</span>
        </div>
        {instance.evidenceImage && (
          <ImageIcon aria-label={t("hasImage")} className="size-5 text-muted-foreground" />
        )}
      </CardContent>
    </Card>
  );
}
