import { useTranslations } from "next-intl";
import { env } from "@/config/env";
import { Link } from "@/i18n/navigation";

export function Footer() {
  const t = useTranslations("About");

  return (
    <footer className="border-t px-4 py-4 text-sm text-muted-foreground sm:px-6">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
        <Link href="/about" className="underline-offset-4 hover:underline">
          {t("creditsTitle")}
        </Link>
        {/*
          Required by the @alpaca-software/40kdc-data licence for any public
          deployment that ships the dataset: visible "Powered by 40kdc-data"
          text + link. Only shown when the dataset is actually bundled.
        */}
        {env.enable40kdcLookup && (
          <a
            href={env.fortyKdcAttributionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-4 hover:underline"
          >
            {t("attribution")}
          </a>
        )}
      </div>
    </footer>
  );
}
