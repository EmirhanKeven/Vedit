import { z } from "zod";

import {
  BeatMapV1Schema,
  RenderMarkerV1Schema,
  ResolutionV1Schema,
} from "./input-project.js";
import { RenderAssetManifestV1Schema } from "./assets.js";
import { RenderLayerV1Schema } from "./layers.js";
import { OutputTargetV1Schema } from "./targets.js";

export const RenderProjectV1Schema = z
  .object({
    id: z
      .string({ error: "Project id must be a string." })
      .min(1, "Project id cannot be empty."),
    resolution: ResolutionV1Schema,
    fps: z
      .number({ error: "Project fps must be a number." })
      .finite("Project fps must be finite.")
      .positive("Project fps must be greater than 0."),
    layers: z.array(RenderLayerV1Schema, {
      error: "Project layers must be an array of valid render layer definitions.",
    }),
    target: OutputTargetV1Schema.optional(),
    assets: RenderAssetManifestV1Schema,
    beatMap: BeatMapV1Schema.optional(),
    markers: z.array(RenderMarkerV1Schema).default([]),
  })
  .strict();

export type RenderProjectV1 = z.infer<typeof RenderProjectV1Schema>;

export const ProjectSchema = RenderProjectV1Schema;
export const RenderProjectSchema = RenderProjectV1Schema;

export type Project = RenderProjectV1;
export type RenderProject = RenderProjectV1;
