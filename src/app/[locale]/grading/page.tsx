import { useTranslations } from "next-intl";
import { GradingPanel } from "@/components/grading/grading-panel";

export default function GradingPage() {
  const t = useTranslations("Grading");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <GradingPanel />
    </div>
  );
}
