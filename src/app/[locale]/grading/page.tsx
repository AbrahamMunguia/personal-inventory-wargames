import { use } from "react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { GradingPanel } from "@/components/grading/grading-panel";

export default function GradingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  // Required for static rendering (output: "export") - see next-intl docs.
  setRequestLocale(locale);
  const t = useTranslations("Grading");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <GradingPanel />
    </div>
  );
}
