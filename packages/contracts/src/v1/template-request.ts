import { z } from "zod";

import { HexColorV1Schema } from "./effects.js";

export const TemplateIdV1Schema = z.enum(
  ["dialogue_to_montage_edit", "beat_escalation_edit", "honored_loop_edit"],
  {
    error:
      "templateId must be one of: dialogue_to_montage_edit, beat_escalation_edit, honored_loop_edit.",
  },
);

export const TemplateParamsV1Schema = z
  .object({
    character: z
      .string({ error: "Template params character must be a string." })
      .min(1, "Template params character cannot be empty."),
    themeColor: HexColorV1Schema,
    autoFetchImages: z
      .boolean({ error: "Template params autoFetchImages must be a boolean." })
      .default(false),
    textLines: z
      .array(
        z
          .string({ error: "Each text line must be a string." })
          .min(1, "Text lines cannot contain empty strings."),
        {
          error: "Template params textLines must be an array of strings.",
        },
      )
      .default([]),
  })
  .strict();

export const TemplateAssetsV1Schema = z
  .object({
    music: z
      .string({ error: "Template assets music must be a string." })
      .min(1, "Template assets music cannot be empty."),
    voiceover: z
      .string({ error: "Template assets voiceover must be a string." })
      .min(1, "Template assets voiceover cannot be empty.")
      .optional(),
    userProvidedImages: z
      .array(
        z
          .string({ error: "Each user provided image must be a string." })
          .min(1, "User provided image entries cannot be empty."),
        {
          error: "Template assets userProvidedImages must be an array of strings.",
        },
      )
      .default([]),
  })
  .strict();

export const TemplateRequestV1Schema = z
  .object({
    templateId: TemplateIdV1Schema,
    params: TemplateParamsV1Schema,
    assets: TemplateAssetsV1Schema,
  })
  .strict();

export type TemplateIdV1 = z.infer<typeof TemplateIdV1Schema>;
export type TemplateParamsV1 = z.infer<typeof TemplateParamsV1Schema>;
export type TemplateAssetsV1 = z.infer<typeof TemplateAssetsV1Schema>;
export type TemplateRequestV1 = z.infer<typeof TemplateRequestV1Schema>;

export const TemplateIdSchema = TemplateIdV1Schema;
export const TemplateParamsSchema = TemplateParamsV1Schema;
export const TemplateAssetsSchema = TemplateAssetsV1Schema;
export const TemplateRequestSchema = TemplateRequestV1Schema;

export type TemplateId = TemplateIdV1;
export type TemplateParams = TemplateParamsV1;
export type TemplateAssets = TemplateAssetsV1;
export type TemplateRequest = TemplateRequestV1;
