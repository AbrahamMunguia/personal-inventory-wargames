import { useTranslations } from "next-intl";
import { env } from "@/config/env";

export default function AboutPage() {
  const t = useTranslations("About");

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="max-w-prose text-muted-foreground">{t("body")}</p>
      <p className="text-sm text-muted-foreground">
        <a
          href={env.fortyKdcAttributionUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="underline-offset-4 hover:underline"
        >
          {t("attribution")}
        </a>
      </p>
    </div>
  );
}
