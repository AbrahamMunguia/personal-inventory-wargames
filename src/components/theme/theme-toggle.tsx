"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEFAULT_THEME } from "@/config/theme";

const subscribe = () => () => {};

/** False in the exported HTML and while hydrating it, true afterwards. */
function useIsHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

/** Night mode on/off. The choice is saved by the surrounding ThemeProvider. */
export function ThemeToggle() {
  const t = useTranslations("Theme");
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useIsHydrated();
  // The saved choice is unknown to the exported HTML: hydrate with the default
  // to match it, then show the real state.
  const isNight = (hydrated ? resolvedTheme : DEFAULT_THEME) === "dark";

  return (
    <Button
      variant="outline"
      size="icon-lg"
      aria-label={t("nightMode")}
      aria-pressed={isNight}
      title={t("nightMode")}
      onClick={() => setTheme(isNight ? "light" : "dark")}
    >
      {/* Picked by CSS, so the icon is right even before hydration. */}
      <Moon aria-hidden="true" className="hidden dark:block" />
      <Sun aria-hidden="true" className="dark:hidden" />
    </Button>
  );
}
