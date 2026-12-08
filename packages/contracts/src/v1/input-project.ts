import { z } from "zod";

import { InputAssetManifestV1Schema } from "./assets.js";
import { ExplainedVideoV1Schema } from "./explained.js";
import { InputLayerV1Schema } from "./layers.js";
import { InputSceneV1Schema } from "./scenes.js";
import {
  ScriptDefaultsV1Schema,
  ScriptSceneV1Schema,
} from "./script-scenes.js";
import {
  OutputTargetIdV1Schema,
  OutputTargetV1Schema,
} from "./targets.js";
import { InputTimeExpressionV1Schema, RenderTimeV1Schema } from "./timing.js";

export const ResolutionV1Schema = z
  .object({
    width: z
      .number({ error: "Resolution width must be a number." })
      .int("Resolution width must be an integer.")
      .positive("Resolution width must be greater than 0."),
    height: z
      .number({ error: "Resolution height must be a number." })
      .int("Resolution height must be an integer.")
      .positive("Resolution height must be greater than 0."),
  })
  .strict();

export const BeatMapV1Schema = z
  .object({
    bpm: z
      .number({ error: "Beat map bpm must be a number." })
      .finite("Beat map bpm must be finite.")
      .positive("Beat map bpm must be greater than 0."),
    beatsSec: z
      .array(
        z
          .number({ error: "Each beat second must be a number." })
          .finite("Each beat second must be finite.")
          .min(0, "Beat seconds cannot be negative."),
        {
          error: "Beat map beatsSec must be an array of numbers.",
        },
      )
      .default([]),
  })
  .strict();

export const InputMarkerV1Schema = z
  .object({
    id: z
      .string({ error: "Marker id must be a string." })
      .min(1, "Marker id cannot be empty."),
    time: InputTimeExpressionV1Schema,
  })
  .strict();

export const RenderMarkerV1Schema = z
  .object({
    id: z
      .string({ error: "Marker id must be a string." })
      .min(1, "Marker id cannot be empty."),
    time: RenderTimeV1Schema,
  })
  .strict();

export const InputProjectV1Schema = z
  .object({
    id: z
      .string({ error: "Project id must be a string." })
      .min(1, "Project id cannot be empty."),
    resolution: ResolutionV1Schema,
    fps: z
      .number({ error: "Project fps must be a number." })
      .finite("Project fps must be finite.")
      .positive("Project fps must be greater than 0."),
    layers: z.array(InputLayerV1Schema, {
      error: "Project layers must be an array of valid input layer definitions.",
    }).default([]),
    scenes: z.array(InputSceneV1Schema).default([]),
    scriptDefaults: ScriptDefaultsV1Schema.optional(),
    script: z.array(ScriptSceneV1Schema).default([]),
    explainedVideo: ExplainedVideoV1Schema.optional(),
    target: OutputTargetV1Schema.optional(),
    targets: z.array(OutputTargetV1Schema).default([]),
    selectedTargetId: OutputTargetIdV1Schema.optional(),
    assets: InputAssetManifestV1Schema,
    beatMap: BeatMapV1Schema.optional(),
    markers: z.array(InputMarkerV1Schema).default([]),
  })
  .strict();

export type ResolutionV1 = z.infer<typeof ResolutionV1Schema>;
export type BeatMapV1 = z.infer<typeof BeatMapV1Schema>;
export type InputMarkerV1 = z.infer<typeof InputMarkerV1Schema>;
export type RenderMarkerV1 = z.infer<typeof RenderMarkerV1Schema>;
export type InputProjectV1 = z.infer<typeof InputProjectV1Schema>;

export const ResolutionSchema = ResolutionV1Schema;
export const BeatMapSchema = BeatMapV1Schema;
export const MarkerSchema = RenderMarkerV1Schema;
export const InputProjectSchema = InputProjectV1Schema;

export type Resolution = ResolutionV1;
export type BeatMap = BeatMapV1;
export type Marker = RenderMarkerV1;
export type InputProject = InputProjectV1;
