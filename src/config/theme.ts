export const THEMES = ["light", "dark"] as const;

export type Theme = (typeof THEMES)[number];

/** Night mode until the user picks otherwise; the OS preference is ignored. */
export const DEFAULT_THEME: Theme = "dark";

/**
 * localStorage key of the saved choice. Namespaced because every GitHub Pages
 * project site of an account shares one origin, and therefore one storage.
 */
export const THEME_STORAGE_KEY = "backlog-bench:theme";
