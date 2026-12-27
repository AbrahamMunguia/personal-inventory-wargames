import { z } from "zod";
import { CATEGORIES, MODEL_STATES } from "./types";

export const categorySchema = z.enum(CATEGORIES);
export const modelStateSchema = z.enum(MODEL_STATES);

export const scaleSpecSchema = z.object({
  scaleRatio: z.string().trim().min(1, "Choose or enter a scale ratio."),
});

export const wargamingSpecSchema = z.object({
  faction: z.string().trim().optional(),
  points: z.coerce.number().int().nonnegative().optional(),
  squadSize: z.coerce.number().int().positive().optional(),
  system: z.string().trim().optional(),
  externalUnitId: z.string().trim().optional(),
  externalUnitName: z.string().trim().optional(),
  externalFactionName: z.string().trim().optional(),
});

export const freestyleSpecSchema = z.object({
  technique: z.string().trim().optional(),
});

const modelDefinitionCommonSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  brand: z.string().trim().optional(),
});

export const modelDefinitionInputSchema = z.discriminatedUnion("category", [
  modelDefinitionCommonSchema.extend({
    category: z.literal("scale"),
    scale: scaleSpecSchema,
  }),
  modelDefinitionCommonSchema.extend({
    category: z.literal("wargaming"),
    wargaming: wargamingSpecSchema,
  }),
  modelDefinitionCommonSchema.extend({
    category: z.literal("freestyle"),
    freestyle: freestyleSpecSchema.optional(),
  }),
]);

export type ModelDefinitionInput = z.infer<typeof modelDefinitionInputSchema>;

export const createInstanceInputSchema = z.object({
  modelDefinitionId: z.string().min(1),
  initialState: modelStateSchema.exclude(["finished"]).default("unbuilt"),
});

export const instanceDescriptionSchema = z
  .string()
  .trim()
  .max(4000, "Keep the description under 4000 characters.");
