import { use } from "react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { env } from "@/config/env";
import { withBasePath } from "@/config/paths";

/**
 * /<locale>/ forwards to the Backlog module.
 *
 * A server-side `redirect()` is not an option in a static export: it is
 * serialized into the RSC payload and only runs after hydration. A meta
 * refresh (React hoists it into <head>) works on any static host, even with
 * JavaScript disabled, and the link is a visible fallback.
 */
export default function LocaleHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Nav");

  const target = withBasePath(
    env.basePath,
    `${getPathname({ href: "/backlog", locale })}/`,
  );

  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${target}`} />
      <p>
        <a href={target} className="underline underline-offset-4">
          {t("backlog")}
        </a>
      </p>
    </>
  );
}
