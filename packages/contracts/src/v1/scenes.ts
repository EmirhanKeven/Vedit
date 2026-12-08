import { z } from "zod";

import { InputLayerV1Schema } from "./layers.js";
import { InputTimeExpressionV1Schema } from "./timing.js";

export const SceneKindV1Schema = z.enum(["generic", "intro", "body", "outro"], {
  error: "Scene kind must be one of: generic, intro, body, outro.",
});

export const InputSceneV1Schema = z
  .object({
    id: z
      .string({ error: "Scene id must be a string." })
      .min(1, "Scene id cannot be empty."),
    title: z.string({ error: "Scene title must be a string." }).optional(),
    kind: SceneKindV1Schema.default("generic"),
    start: InputTimeExpressionV1Schema.optional(),
    end: InputTimeExpressionV1Schema.optional(),
    durationSec: z
      .number({ error: "Scene durationSec must be a number." })
      .finite("Scene durationSec must be finite.")
      .positive("Scene durationSec must be greater than 0.")
      .optional(),
    layers: z
      .array(InputLayerV1Schema, {
        error: "Scene layers must be an array of valid input layer definitions.",
      })
      .default([]),
  })
  .strict();

export type SceneKindV1 = z.infer<typeof SceneKindV1Schema>;
export type InputSceneV1 = z.infer<typeof InputSceneV1Schema>;

export const SceneKindSchema = SceneKindV1Schema;
export const InputSceneSchema = InputSceneV1Schema;

export type SceneKind = SceneKindV1;
export type InputScene = InputSceneV1;
