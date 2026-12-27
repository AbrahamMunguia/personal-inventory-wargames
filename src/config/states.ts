import { MODEL_STATES, type ModelState } from "@/lib/domain/types";

export interface StateConfig {
  id: ModelState;
  /** Key into the "states" namespace of the messages files. */
  messageKey: string;
}

export const STATE_ORDER: readonly ModelState[] = MODEL_STATES;

export const STATE_CONFIG: Record<ModelState, StateConfig> = {
  unbuilt: { id: "unbuilt", messageKey: "unbuilt" },
  building: { id: "building", messageKey: "building" },
  painting: { id: "painting", messageKey: "painting" },
  finished: { id: "finished", messageKey: "finished" },
};

/**
 * Once created, an instance may move freely between any two states via the
 * Workflow board, so stages that don't apply to a kit can be skipped. The only
 * restriction is at creation time (see createInstanceInputSchema): new
 * instances never start as "finished".
 */
export function nextStates(current: ModelState): ModelState[] {
  return STATE_ORDER.filter((state) => state !== current);
}
