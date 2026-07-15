import type { Category } from "@/lib/domain/types";

export interface CategoryConfig {
  id: Category;
  /** Key into the "categories" namespace of the messages files. */
  messageKey: string;
  icon: "ruler" | "swords" | "brush";
}

export const CATEGORY_CONFIG: Record<Category, CategoryConfig> = {
  scale: { id: "scale", messageKey: "scale", icon: "ruler" },
  wargaming: { id: "wargaming", messageKey: "wargaming", icon: "swords" },
  freestyle: { id: "freestyle", messageKey: "freestyle", icon: "brush" },
};

export const CATEGORY_ORDER: Category[] = ["scale", "wargaming", "freestyle"];
