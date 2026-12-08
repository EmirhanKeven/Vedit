import { z } from "zod";

import { InputProjectV1Schema } from "./input-project.js";
import { RenderProjectV1Schema } from "./render-project.js";
import { TemplateRequestV1Schema } from "./template-request.js";

export const RenderJobNameV1Schema = z.literal("render");

export const RenderJobInputV1Schema = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("inputProject"),
      project: InputProjectV1Schema,
    })
    .strict(),
  z
    .object({
      type: z.literal("renderProject"),
      project: RenderProjectV1Schema,
    })
    .strict(),
  z
    .object({
      type: z.literal("templateRequest"),
      request: TemplateRequestV1Schema,
    })
    .strict(),
]);

export const RenderJobDataV1Schema = z
  .object({
    input: RenderJobInputV1Schema,
  })
  .strict();

export const RenderJobResultV1Schema = z.string();

export type RenderJobNameV1 = z.infer<typeof RenderJobNameV1Schema>;
export type RenderJobInputV1 = z.infer<typeof RenderJobInputV1Schema>;
export type RenderJobDataV1 = z.infer<typeof RenderJobDataV1Schema>;
export type RenderJobResultV1 = z.infer<typeof RenderJobResultV1Schema>;

export type RenderJobName = RenderJobNameV1;
export type RenderJobData = RenderJobDataV1;
export type RenderJobResult = RenderJobResultV1;
