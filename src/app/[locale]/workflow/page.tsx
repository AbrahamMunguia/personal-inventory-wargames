import { use } from "react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { WorkflowBoard } from "@/components/workflow/workflow-board";

export default function WorkflowPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  // Required for static rendering (output: "export") - see next-intl docs.
  setRequestLocale(locale);
  const t = useTranslations("Workflow");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <WorkflowBoard />
    </div>
  );
}
