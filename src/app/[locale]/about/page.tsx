import { use } from "react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { env } from "@/config/env";
import { withBasePath } from "@/config/paths";

const externalLinkClass = "underline underline-offset-4";

export default function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  // Required for static rendering (output: "export") - see next-intl docs.
  setRequestLocale(locale);
  const t = useTranslations("About");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("body")}</p>
      </div>

      <section
        aria-labelledby="credits-heading"
        className="flex max-w-prose flex-col gap-3 text-sm text-muted-foreground"
      >
        <h2 id="credits-heading" className="text-base font-semibold text-foreground">
          {t("creditsTitle")}
        </h2>
        {env.enable40kdcLookup && (
          <>
            <p>
              <a
                href={env.fortyKdcAttributionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={externalLinkClass}
              >
                {t("attribution")}
              </a>
            </p>
            <p>
              {t("dataLicense")}{" "}
              <a
                href={env.fortyKdcSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={externalLinkClass}
              >
                {t("dataLicenseLink")}
              </a>
            </p>
          </>
        )}
        <p>{t("trademarkDisclaimer")}</p>
        <p>{t("brandsDisclaimer")}</p>
        <p>
          {t("iconsCredit")}{" "}
          <a
            href={withBasePath(env.basePath, "/licenses/lucide.txt")}
            className={externalLinkClass}
          >
            {t("iconsLicenseLink")}
          </a>
        </p>
      </section>
    </div>
  );
}
