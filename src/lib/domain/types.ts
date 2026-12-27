export const CATEGORIES = ["scale", "wargaming", "freestyle"] as const;
export type Category = (typeof CATEGORIES)[number];

/** Hobby stages, in order. Stages may be skipped or revisited freely. */
export const MODEL_STATES = [
  "unbuilt",
  "building",
  "painting",
  "finished",
] as const;
export type ModelState = (typeof MODEL_STATES)[number];

/** Every stage after "unbuilt", i.e. where some work has been done. */
export const WORKED_STATES = ["building", "painting", "finished"] as const satisfies readonly ModelState[];
export type WorkedState = (typeof WORKED_STATES)[number];

export interface ScaleSpec {
  /** e.g. "1:35", or a user-typed ratio when scaleRatio === "custom". */
  scaleRatio: string;
}

export interface WargamingSpec {
  /** Free text army/faction, e.g. "Space Marines". */
  faction?: string;
  points?: number;
  /** Number of miniatures packaged/boxed together as one model, e.g. a 5-model squad. */
  squadSize?: number;
  /** Free text, e.g. "Warhammer 40,000" - not validated against a fixed list. */
  system?: string;
  /** Optional link into @alpaca-software/40kdc-data for autofill/reference. */
  externalUnitId?: string;
  externalUnitName?: string;
  externalFactionName?: string;
}

export interface FreestyleSpec {
  /** Free text, e.g. "3D printed", "sculpted". */
  technique?: string;
}

interface ModelDefinitionBase {
  id: string;
  name: string;
  /** Free text brand/manufacturer input - not validated, per README. */
  brand?: string;
  createdAt: string;
  updatedAt: string;
}

export type ModelDefinition = ModelDefinitionBase &
  (
    | { category: "scale"; scale: ScaleSpec }
    | { category: "wargaming"; wargaming: WargamingSpec }
    | { category: "freestyle"; freestyle?: FreestyleSpec }
  );

export interface EvidenceImage {
  blobKey: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface AiAnalysis {
  summary: string;
  comparedInstanceIds: string[];
  provider: string;
  generatedAt: string;
}

export interface ModelInstance {
  id: string;
  modelDefinitionId: string;
  state: ModelState;
  /** User's own notes about this specific build - optional. */
  description?: string;
  /** Generated comparison against the user's own prior finished work. */
  aiAnalysis?: AiAnalysis;
  /** Only settable while state === "finished". */
  evidenceImage?: EvidenceImage;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  finishedAt?: string;
}
