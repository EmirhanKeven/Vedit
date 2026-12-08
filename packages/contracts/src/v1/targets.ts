import { z } from "zod";

export const OutputTargetIdV1Schema = z.enum([
  "vertical_short_9_16",
  "youtube_horizontal_16_9",
]);

export const OutputFormatHintV1Schema = z.enum(["vertical", "horizontal", "square", "custom"]);

export const LayoutBoxV1Schema = z
  .object({
    x: z.number({ error: "Layout box x must be a number." }).finite(),
    y: z.number({ error: "Layout box y must be a number." }).finite(),
    width: z
      .number({ error: "Layout box width must be a number." })
      .finite()
      .positive("Layout box width must be greater than 0."),
    height: z
      .number({ error: "Layout box height must be a number." })
      .finite()
      .positive("Layout box height must be greater than 0."),
  })
  .strict();

export const LayoutSafeZonesV1Schema = z
  .object({
    action: LayoutBoxV1Schema,
    title: LayoutBoxV1Schema,
    caption: LayoutBoxV1Schema,
  })
  .strict();

export const OutputTargetV1Schema = z
  .object({
    id: z.union([
      OutputTargetIdV1Schema,
      z
        .string({ error: "Output target id must be a string." })
        .min(1, "Output target id cannot be empty."),
    ]),
    width: z
      .number({ error: "Output target width must be a number." })
      .int("Output target width must be an integer.")
      .positive("Output target width must be greater than 0."),
    height: z
      .number({ error: "Output target height must be a number." })
      .int("Output target height must be an integer.")
      .positive("Output target height must be greater than 0."),
    fps: z
      .number({ error: "Output target fps must be a number." })
      .finite("Output target fps must be finite.")
      .positive("Output target fps must be greater than 0."),
    format: OutputFormatHintV1Schema,
    aspectRatio: z
      .string({ error: "Output target aspectRatio must be a string." })
      .min(1, "Output target aspectRatio cannot be empty."),
    safeZones: LayoutSafeZonesV1Schema,
  })
  .strict();

export type OutputTargetIdV1 = z.infer<typeof OutputTargetIdV1Schema>;
export type OutputFormatHintV1 = z.infer<typeof OutputFormatHintV1Schema>;
export type LayoutBoxV1 = z.infer<typeof LayoutBoxV1Schema>;
export type LayoutSafeZonesV1 = z.infer<typeof LayoutSafeZonesV1Schema>;
export type OutputTargetV1 = z.infer<typeof OutputTargetV1Schema>;

export const VERTICAL_SHORT_9_16_TARGET_V1 = OutputTargetV1Schema.parse({
  id: "vertical_short_9_16",
  width: 1080,
  height: 1920,
  fps: 30,
  format: "vertical",
  aspectRatio: "9:16",
  safeZones: {
    action: { x: 54, y: 96, width: 972, height: 1728 },
    title: { x: 108, y: 192, width: 864, height: 384 },
    caption: { x: 108, y: 1344, width: 864, height: 384 },
  },
});

export const YOUTUBE_HORIZONTAL_16_9_TARGET_V1 = OutputTargetV1Schema.parse({
  id: "youtube_horizontal_16_9",
  width: 1920,
  height: 1080,
  fps: 30,
  format: "horizontal",
  aspectRatio: "16:9",
  safeZones: {
    action: { x: 96, y: 54, width: 1728, height: 972 },
    title: { x: 192, y: 108, width: 1536, height: 216 },
    caption: { x: 192, y: 756, width: 1536, height: 216 },
  },
});

export const OUTPUT_TARGET_PRESETS_V1 = {
  vertical_short_9_16: VERTICAL_SHORT_9_16_TARGET_V1,
  youtube_horizontal_16_9: YOUTUBE_HORIZONTAL_16_9_TARGET_V1,
} as const satisfies Record<OutputTargetIdV1, OutputTargetV1>;

export const getOutputTargetPresetV1 = (targetId: OutputTargetIdV1): OutputTargetV1 => {
  return OUTPUT_TARGET_PRESETS_V1[targetId];
};

export const OutputTargetIdSchema = OutputTargetIdV1Schema;
export const OutputFormatHintSchema = OutputFormatHintV1Schema;
export const LayoutBoxSchema = LayoutBoxV1Schema;
export const LayoutSafeZonesSchema = LayoutSafeZonesV1Schema;
export const OutputTargetSchema = OutputTargetV1Schema;

export type OutputTargetId = OutputTargetIdV1;
export type OutputFormatHint = OutputFormatHintV1;
export type LayoutBox = LayoutBoxV1;
export type LayoutSafeZones = LayoutSafeZonesV1;
export type OutputTarget = OutputTargetV1;
