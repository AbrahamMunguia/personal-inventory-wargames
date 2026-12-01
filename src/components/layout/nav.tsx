"use client";

import { useTranslations } from "next-intl";
import { Boxes, Kanban, Images, Library, Sparkles } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/collections", messageKey: "collections", icon: Library },
  { href: "/backlog", messageKey: "backlog", icon: Boxes },
  { href: "/workflow", messageKey: "workflow", icon: Kanban },
  { href: "/gallery", messageKey: "gallery", icon: Images },
  { href: "/grading", messageKey: "grading", icon: Sparkles },
] as const;

export function Nav() {
  const t = useTranslations("Nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("mainLabel")} className="flex flex-wrap gap-1">
      {NAV_ITEMS.map(({ href, messageKey, icon: Icon }) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            {t(messageKey)}
          </Link>
        );
      })}
    </nav>
  );
}
