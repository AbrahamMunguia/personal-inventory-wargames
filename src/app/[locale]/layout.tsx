import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { routing } from "@/i18n/routing";
import { isRtlLocale } from "@/config/locales";
import { env } from "@/config/env";
import { DEFAULT_THEME } from "@/config/theme";
import { QueryClientProvider } from "@/lib/query/query-client-provider";
import { AppShell } from "@/components/layout/app-shell";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { InventorySeeder } from "@/components/inventory/inventory-seeder";
import { fontVariables } from "../fonts";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: env.appName,
  description:
    "Personal wargaming and scale-model backlog, workflow, gallery, and grading tracker.",
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const messages = await getMessages();
  const direction = isRtlLocale(locale) ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={direction}
      className={`${fontVariables} ${DEFAULT_THEME} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <NextIntlClientProvider messages={messages}>
            <DirectionProvider direction={direction}>
              <QueryClientProvider>
                <InventorySeeder />
                <AppShell>{children}</AppShell>
                <Toaster />
              </QueryClientProvider>
            </DirectionProvider>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
