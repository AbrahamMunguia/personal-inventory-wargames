import type { ModelState } from "@/lib/domain/types";

export interface StateConfig {
  id: ModelState;
  /** Key into the "states" namespace of the messages files. */
  messageKey: string;
}

export const STATE_ORDER: ModelState[] = ["backlog", "ongoing", "finished"];

export const STATE_CONFIG: Record<ModelState, StateConfig> = {
  backlog: { id: "backlog", messageKey: "backlog" },
  ongoing: { id: "ongoing", messageKey: "ongoing" },
  finished: { id: "finished", messageKey: "finished" },
};

/**
 * Once created, an instance may move freely between any two states via the
 * Workflow board. The only restriction is at creation time (see
 * createInstanceInputSchema): new instances start in "backlog" or "ongoing",
 * never "finished".
 */
export function nextStates(current: ModelState): ModelState[] {
  return STATE_ORDER.filter((state) => state !== current);
}
