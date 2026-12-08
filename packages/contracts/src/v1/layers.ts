import { z } from "zod";

import {
  HexColorV1Schema,
  InputEffectV1Schema,
  RenderEffectV1Schema,
} from "./effects.js";
import { LayoutPositionV1Schema } from "./layout.js";
import { InputTimeExpressionV1Schema, RenderTimeV1Schema } from "./timing.js";

export const LayerFitV1Schema = z.enum(["contain", "cover", "fill"], {
  error: "Layer fit must be one of: contain, cover, fill.",
});

export const ImageObjectFitV1Schema = z.enum(
  ["cover", "contain", "fill", "none", "scale-down", "pan-horizontal"],
  {
    error: "Image objectFit must be one of: cover, contain, fill, none, scale-down, pan-horizontal.",
  },
);

export const BaseLayerStyleV1Schema = z
  .object({
    filter: z.string({ error: "Layer style filter must be a string." }).optional(),
  })
  .strict();

export const ImageStyleV1Schema = BaseLayerStyleV1Schema.extend({
  objectFit: ImageObjectFitV1Schema.optional(),
  objectPosition: z.string({ error: "Image layer style objectPosition must be a string." }).optional(),
  width: z.string({ error: "Image layer style width must be a string." }).optional(),
  height: z.string({ error: "Image layer style height must be a string." }).optional(),
  border: z.string({ error: "Image layer style border must be a string." }).optional(),
  borderRadius: z.string({ error: "Image layer style borderRadius must be a string." }).optional(),
  boxShadow: z.string({ error: "Image layer style boxShadow must be a string." }).optional(),
  backgroundColor: z.string({ error: "Image layer style backgroundColor must be a string." }).optional(),
}).strict();

export const TextAlignV1Schema = z.enum(["left", "center", "right"], {
  error: "Text alignment must be one of: left, center, right.",
});

export const TextLayerStyleV1Schema = BaseLayerStyleV1Schema.extend({
  textAlign: TextAlignV1Schema.optional(),
  verticalAnchor: z.enum(["top", "center", "bottom"]).optional(),
  textShadow: z
    .string({ error: "Text layer style textShadow must be a string." })
    .default(""),
  width: z.string({ error: "Text layer style width must be a string." }).optional(),
  height: z.string({ error: "Text layer style height must be a string." }).optional(),
  maxWidth: z.string({ error: "Text layer style maxWidth must be a string." }).optional(),
  padding: z.string({ error: "Text layer style padding must be a string." }).optional(),
  fontWeight: z.number({ error: "Text layer style fontWeight must be a number." }).int().min(100).max(900).optional(),
  lineHeight: z.number({ error: "Text layer style lineHeight must be a number." }).finite().positive().optional(),
  letterSpacing: z.string({ error: "Text layer style letterSpacing must be a string." }).optional(),
  textTransform: z.enum(["none", "uppercase", "lowercase", "capitalize"]).optional(),
  fontStyle: z.enum(["normal", "italic"]).optional(),
  overflowWrap: z.enum(["normal", "break-word", "anywhere"]).optional(),
  background: z.string({ error: "Text layer style background must be a string." }).optional(),
  backgroundColor: z.string({ error: "Text layer style backgroundColor must be a string." }).optional(),
  border: z.string({ error: "Text layer style border must be a string." }).optional(),
  borderRadius: z.string({ error: "Text layer style borderRadius must be a string." }).optional(),
  boxShadow: z.string({ error: "Text layer style boxShadow must be a string." }).optional(),
}).strict();

export const PositionV1Schema = z
  .object({
    x: z
      .number({ error: "Text position x must be a number." })
      .finite("Text position x must be finite."),
    y: z
      .number({ error: "Text position y must be a number." })
      .finite("Text position y must be finite."),
  })
    .strict();

export const InputPositionV1Schema = z.union([PositionV1Schema, LayoutPositionV1Schema]);

const createBaseLayerSchema = (
  timeSchema: typeof InputTimeExpressionV1Schema | typeof RenderTimeV1Schema,
  effectSchema: typeof InputEffectV1Schema | typeof RenderEffectV1Schema,
) =>
  z
    .object({
      id: z
        .string({ error: "Layer id must be a string." })
        .min(1, "Layer id cannot be empty."),
      name: z
        .string({ error: "Layer name must be a string." })
        .min(1, "Layer name cannot be empty."),
      start: timeSchema,
      end: timeSchema,
      effects: z
        .array(effectSchema, {
          error: "Layer effects must be an array of valid effect definitions.",
        })
        .default([]),
      style: BaseLayerStyleV1Schema.optional(),
      zIndex: z
        .number({ error: "Layer zIndex must be a number." })
        .int("Layer zIndex must be an integer.")
        .default(0),
    })
    .strict();

const createLayerSchemas = (
  timeSchema: typeof InputTimeExpressionV1Schema | typeof RenderTimeV1Schema,
  effectSchema: typeof InputEffectV1Schema | typeof RenderEffectV1Schema,
) => {
  const baseLayerSchema = createBaseLayerSchema(timeSchema, effectSchema);

  const imageLayerSchema = baseLayerSchema
    .extend({
      type: z.literal("image"),
      assetId: z
        .string({ error: "Image layer assetId must be a string." })
        .min(1, "Image layer assetId cannot be empty."),
      fit: LayerFitV1Schema.default("cover"),
      style: ImageStyleV1Schema.optional(),
    })
    .strict();

  const videoLayerSchema = baseLayerSchema
    .extend({
      type: z.literal("video"),
      assetId: z
        .string({ error: "Video layer assetId must be a string." })
        .min(1, "Video layer assetId cannot be empty."),
      volume: z
        .number({ error: "Video layer volume must be a number." })
        .finite("Video layer volume must be finite.")
        .min(0, "Video layer volume cannot be negative.")
        .default(1),
      trimStart: z
        .number({ error: "Video layer trimStart must be a number." })
        .finite("Video layer trimStart must be finite.")
        .min(0, "Video layer trimStart cannot be negative.")
        .default(0),
    })
    .strict();

  const textLayerSchema = baseLayerSchema
    .extend({
      type: z.literal("text"),
      content: z
        .string({ error: "Text layer content must be a string." })
        .min(1, "Text layer content cannot be empty."),
      fontFamily: z
        .string({ error: "Text layer fontFamily must be a string." })
        .min(1, "Text layer fontFamily cannot be empty."),
      fontSize: z
        .number({ error: "Text layer fontSize must be a number." })
        .finite("Text layer fontSize must be finite.")
        .positive("Text layer fontSize must be greater than 0."),
      color: HexColorV1Schema,
      textAlign: TextAlignV1Schema.default("center"),
      accentPhrase: z.string({ error: "Text layer accentPhrase must be a string." }).optional(),
      accentColor: HexColorV1Schema.optional(),
      position: PositionV1Schema,
      style: TextLayerStyleV1Schema.optional(),
    })
    .strict();

  const audioLayerSchema = baseLayerSchema
    .extend({
      type: z.literal("audio"),
      assetId: z
        .string({ error: "Audio layer assetId must be a string." })
        .min(1, "Audio layer assetId cannot be empty."),
      volume: z
        .number({ error: "Audio layer volume must be a number." })
        .finite("Audio layer volume must be finite.")
        .min(0, "Audio layer volume cannot be negative.")
        .default(1),
      ducking: z.boolean({ error: "Audio layer ducking must be a boolean." }).default(false),
    })
    .strict();

  return {
    baseLayerSchema,
    imageLayerSchema,
    videoLayerSchema,
    textLayerSchema,
    audioLayerSchema,
    layerSchema: z.discriminatedUnion("type", [
      imageLayerSchema,
      videoLayerSchema,
      textLayerSchema,
      audioLayerSchema,
    ]),
  };
};

const inputLayerSchemas = createLayerSchemas(InputTimeExpressionV1Schema, InputEffectV1Schema);
const renderLayerSchemas = createLayerSchemas(RenderTimeV1Schema, RenderEffectV1Schema);

export const InputBaseLayerV1Schema = inputLayerSchemas.baseLayerSchema;
export const InputImageLayerV1Schema = inputLayerSchemas.imageLayerSchema
  .extend({
    position: InputPositionV1Schema.optional(),
  })
  .strict();
export const InputVideoLayerV1Schema = inputLayerSchemas.videoLayerSchema;
export const InputTextLayerV1Schema = inputLayerSchemas.textLayerSchema
  .extend({
    position: InputPositionV1Schema,
  })
  .strict();
export const InputAudioLayerV1Schema = inputLayerSchemas.audioLayerSchema;
export const InputLayerV1Schema = z.discriminatedUnion("type", [
  InputImageLayerV1Schema,
  InputVideoLayerV1Schema,
  InputTextLayerV1Schema,
  InputAudioLayerV1Schema,
]);

export const RenderBaseLayerV1Schema = renderLayerSchemas.baseLayerSchema;
export const RenderImageLayerV1Schema = renderLayerSchemas.imageLayerSchema
  .extend({
    position: PositionV1Schema.optional(),
  })
  .strict();
export const RenderVideoLayerV1Schema = renderLayerSchemas.videoLayerSchema;
export const RenderTextLayerV1Schema = renderLayerSchemas.textLayerSchema;
export const RenderAudioLayerV1Schema = renderLayerSchemas.audioLayerSchema;
export const RenderLeafLayerV1Schema = z.discriminatedUnion("type", [
  RenderImageLayerV1Schema,
  RenderVideoLayerV1Schema,
  RenderTextLayerV1Schema,
  RenderAudioLayerV1Schema,
]);
export const RenderGroupLayerV1Schema = renderLayerSchemas.baseLayerSchema
  .extend({
    type: z.literal("group"),
    children: z.array(RenderLeafLayerV1Schema).min(1),
    clip: z.boolean().default(false),
  })
  .strict();
export const RenderLayerV1Schema = z.discriminatedUnion("type", [
  RenderImageLayerV1Schema,
  RenderVideoLayerV1Schema,
  RenderTextLayerV1Schema,
  RenderAudioLayerV1Schema,
  RenderGroupLayerV1Schema,
]);

export type LayerFitV1 = z.infer<typeof LayerFitV1Schema>;
export type ImageObjectFitV1 = z.infer<typeof ImageObjectFitV1Schema>;
export type BaseLayerStyleV1 = z.infer<typeof BaseLayerStyleV1Schema>;
export type ImageStyleV1 = z.infer<typeof ImageStyleV1Schema>;
export type TextLayerStyleV1 = z.infer<typeof TextLayerStyleV1Schema>;
export type TextAlignV1 = z.infer<typeof TextAlignV1Schema>;
export type PositionV1 = z.infer<typeof PositionV1Schema>;
export type InputPositionV1 = z.infer<typeof InputPositionV1Schema>;

export type InputBaseLayerV1 = z.infer<typeof InputBaseLayerV1Schema>;
export type InputImageLayerV1 = z.infer<typeof InputImageLayerV1Schema>;
export type InputVideoLayerV1 = z.infer<typeof InputVideoLayerV1Schema>;
export type InputTextLayerV1 = z.infer<typeof InputTextLayerV1Schema>;
export type InputAudioLayerV1 = z.infer<typeof InputAudioLayerV1Schema>;
export type InputLayerV1 = z.infer<typeof InputLayerV1Schema>;

export type RenderBaseLayerV1 = z.infer<typeof RenderBaseLayerV1Schema>;
export type RenderImageLayerV1 = z.infer<typeof RenderImageLayerV1Schema>;
export type RenderVideoLayerV1 = z.infer<typeof RenderVideoLayerV1Schema>;
export type RenderTextLayerV1 = z.infer<typeof RenderTextLayerV1Schema>;
export type RenderAudioLayerV1 = z.infer<typeof RenderAudioLayerV1Schema>;
export type RenderLayerV1 = z.infer<typeof RenderLayerV1Schema>;
export type RenderLeafLayerV1 = z.infer<typeof RenderLeafLayerV1Schema>;
export type RenderGroupLayerV1 = z.infer<typeof RenderGroupLayerV1Schema>;

export const BaseLayerV1Schema = RenderBaseLayerV1Schema;
export const ImageLayerV1Schema = RenderImageLayerV1Schema;
export const VideoLayerV1Schema = RenderVideoLayerV1Schema;
export const TextLayerV1Schema = RenderTextLayerV1Schema;
export const AudioLayerV1Schema = RenderAudioLayerV1Schema;
export const LayerV1Schema = RenderLayerV1Schema;

export type BaseLayerV1 = RenderBaseLayerV1;
export type ImageLayerV1 = RenderImageLayerV1;
export type VideoLayerV1 = RenderVideoLayerV1;
export type TextLayerV1 = RenderTextLayerV1;
export type AudioLayerV1 = RenderAudioLayerV1;
export type LayerV1 = RenderLayerV1;

export const LayerFitSchema = LayerFitV1Schema;
export const ImageObjectFitSchema = ImageObjectFitV1Schema;
export const BaseLayerStyleSchema = BaseLayerStyleV1Schema;
export const ImageStyleSchema = ImageStyleV1Schema;
export const TextLayerStyleSchema = TextLayerStyleV1Schema;
export const TextAlignSchema = TextAlignV1Schema;
export const PositionSchema = PositionV1Schema;
export const BaseLayerSchema = RenderBaseLayerV1Schema;
export const ImageLayerSchema = RenderImageLayerV1Schema;
export const VideoLayerSchema = RenderVideoLayerV1Schema;
export const TextLayerSchema = RenderTextLayerV1Schema;
export const AudioLayerSchema = RenderAudioLayerV1Schema;
export const LayerSchema = RenderLayerV1Schema;

export type LayerFit = LayerFitV1;
export type ImageObjectFit = ImageObjectFitV1;
export type BaseLayerStyle = BaseLayerStyleV1;
export type ImageStyle = ImageStyleV1;
export type TextLayerStyle = TextLayerStyleV1;
export type TextAlign = TextAlignV1;
export type Position = PositionV1;
export type BaseLayer = RenderBaseLayerV1;
export type ImageLayer = RenderImageLayerV1;
export type VideoLayer = RenderVideoLayerV1;
export type TextLayer = RenderTextLayerV1;
export type AudioLayer = RenderAudioLayerV1;
export type Layer = RenderLayerV1;
