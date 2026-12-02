"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ImageIcon } from "lucide-react";
import type { ModelInstance } from "@/lib/domain/types";
import { STATE_CONFIG } from "@/config/states";
import { useInstanceDateLabel } from "./use-instance-date-label";

export function InstanceCard({ instance }: { instance: ModelInstance }) {
  const t = useTranslations("Instance");
  const tStates = useTranslations("States");
  const dateLabel = useInstanceDateLabel()(instance);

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
