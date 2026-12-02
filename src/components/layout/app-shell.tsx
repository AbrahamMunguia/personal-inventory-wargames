import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Nav } from "./nav";
import { Footer } from "./footer";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations("App");

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
            <span className="text-lg font-semibold tracking-tight">
              {t("name")}
            </span>
            <ThemeToggle />
          </div>
          <Nav />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
      <Footer />
    </div>
  );
}
