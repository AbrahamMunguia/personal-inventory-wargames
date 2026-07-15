import { useTranslations } from "next-intl";
import { WorkflowBoard } from "@/components/workflow/workflow-board";

export default function WorkflowPage() {
  const t = useTranslations("Workflow");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <WorkflowBoard />
    </div>
  );
}
