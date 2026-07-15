import { useTranslations, useFormatter } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import type { AiAnalysis } from "@/lib/domain/types";

export function AiAnalysisResult({ analysis }: { analysis: AiAnalysis }) {
  const t = useTranslations("Grading");
  const format = useFormatter();

  return (
    <Card>
      <CardContent className="flex flex-col gap-2 py-3">
        <p>{analysis.summary}</p>
        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
          <span>{t("comparedAgainst", { count: analysis.comparedInstanceIds.length })}</span>
          <span>
            {t("generatedOn", {
              date: format.dateTime(new Date(analysis.generatedAt), "medium"),
            })}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
