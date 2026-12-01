import type { ModelDefinition } from "./types";

/** `t` should resolve keys from the "ModelForm" message namespace. */
export function specSummary(
  definition: ModelDefinition,
  t: (key: string) => string,
): string {
  if (definition.category === "scale") {
    return `${t("scaleRatioLabel")}: ${definition.scale.scaleRatio}`;
  }
  if (definition.category === "wargaming") {
    const parts: string[] = [];
    if (definition.wargaming.faction) parts.push(definition.wargaming.faction);
    if (definition.wargaming.points != null) {
      parts.push(`${definition.wargaming.points} ${t("pointsLabel")}`);
    }
    if (definition.wargaming.squadSize != null) {
      parts.push(`x${definition.wargaming.squadSize}`);
    }
    if (definition.wargaming.system) parts.push(definition.wargaming.system);
    return parts.join(" · ");
  }
  return definition.freestyle?.technique ?? "";
}
