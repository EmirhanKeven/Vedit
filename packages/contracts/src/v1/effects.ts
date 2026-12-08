import { z } from "zod";

import { InputTimeExpressionV1Schema, RenderTimeV1Schema } from "./timing.js";

export const HexColorV1Schema = z
  .string({ error: "Color must be a string." })
  .regex(
    /^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/,
    "Color must be a valid HEX value like #FFF or #FF00AA.",
  );

export const EasingV1Schema = z.enum(["linear", "easeIn", "easeOut", "easeInOut"], {
  error: "Easing must be one of: linear, easeIn, easeOut, easeInOut.",
});

const createBaseEffectSchema = (timeSchema: typeof InputTimeExpressionV1Schema | typeof RenderTimeV1Schema) =>
  z
    .object({
      id: z
        .string({ error: "Effect id must be a string." })
        .min(1, "Effect id cannot be empty."),
      start: timeSchema,
      end: timeSchema,
      easing: EasingV1Schema.default("linear"),
    })
    .strict();

const createEffectSchemas = (timeSchema: typeof InputTimeExpressionV1Schema | typeof RenderTimeV1Schema) => {
  const baseEffectSchema = createBaseEffectSchema(timeSchema);

  const shakeEffectSchema = baseEffectSchema
    .extend({
      type: z.literal("shake"),
      amount: z
        .number({ error: "Shake effect amount must be a number." })
        .finite("Shake effect amount must be finite.")
        .min(0, "Shake effect amount cannot be negative."),
      frequency: z
        .number({ error: "Shake effect frequency must be a number." })
        .finite("Shake effect frequency must be finite.")
        .positive("Shake effect frequency must be greater than 0."),
    })
    .strict();

  const zoomEffectSchema = baseEffectSchema
    .extend({
      type: z.literal("zoom"),
      from: z
        .number({ error: "Zoom effect from must be a number." })
        .finite("Zoom effect from must be finite.")
        .min(0, "Zoom effect from cannot be negative."),
      to: z
        .number({ error: "Zoom effect to must be a number." })
        .finite("Zoom effect to must be finite.")
        .min(0, "Zoom effect to cannot be negative."),
    })
    .strict();

  const blurEffectSchema = baseEffectSchema
    .extend({
      type: z.literal("blur"),
      startAmount: z
        .number({ error: "Blur effect startAmount must be a number." })
        .finite("Blur effect startAmount must be finite.")
        .min(0, "Blur effect startAmount cannot be negative."),
      endAmount: z
        .number({ error: "Blur effect endAmount must be a number." })
        .finite("Blur effect endAmount must be finite.")
        .min(0, "Blur effect endAmount cannot be negative."),
    })
    .strict();

  const flashEffectSchema = baseEffectSchema
    .extend({
      type: z.literal("flash"),
      color: HexColorV1Schema,
      intensity: z
        .number({ error: "Flash effect intensity must be a number." })
        .finite("Flash effect intensity must be finite.")
        .min(0, "Flash effect intensity cannot be negative.")
        .max(1, "Flash effect intensity cannot be greater than 1."),
    })
    .strict();

  const pivotRotateEffectSchema = baseEffectSchema
    .extend({
      type: z.literal("pivotRotate"),
      fromAngle: z
        .number({ error: "Pivot rotate effect fromAngle must be a number." })
        .finite("Pivot rotate effect fromAngle must be finite."),
      toAngle: z
        .number({ error: "Pivot rotate effect toAngle must be a number." })
        .finite("Pivot rotate effect toAngle must be finite."),
      origin: z
        .string({ error: "Pivot rotate effect origin must be a string." })
        .min(1, "Pivot rotate effect origin cannot be empty."),
    })
    .strict();

  const colorSwapEffectSchema = baseEffectSchema
    .extend({
      type: z.literal("colorSwap"),
      filter: z
        .string({ error: "Color swap effect filter must be a string." })
        .min(1, "Color swap effect filter cannot be empty."),
    })
    .strict();

  const panEffectSchema = z
    .object({
      type: z.literal("pan"),
      startX: z
        .number({ error: "Pan effect startX must be a number." })
        .finite("Pan effect startX must be finite."),
      endX: z
        .number({ error: "Pan effect endX must be a number." })
        .finite("Pan effect endX must be finite."),
      startY: z
        .number({ error: "Pan effect startY must be a number." })
        .finite("Pan effect startY must be finite.")
        .optional(),
      endY: z
        .number({ error: "Pan effect endY must be a number." })
        .finite("Pan effect endY must be finite.")
        .optional(),
      start: timeSchema.optional(),
      end: timeSchema.optional(),
    })
    .strict();

  const translateEffectSchema = baseEffectSchema
    .extend({
      type: z.literal("translate"),
      fromX: z.number().finite(),
      toX: z.number().finite(),
      fromY: z.number().finite(),
      toY: z.number().finite(),
    })
    .strict();

  const opacityEffectSchema = z
    .object({
      type: z.literal("opacity"),
      from: z
        .number({ error: "Opacity effect from must be a number." })
        .finite("Opacity effect from must be finite."),
      to: z
        .number({ error: "Opacity effect to must be a number." })
        .finite("Opacity effect to must be finite."),
      easing: EasingV1Schema.optional(),
      start: timeSchema.optional(),
      end: timeSchema.optional(),
    })
    .strict();

  const typewriterEffectSchema = baseEffectSchema
    .extend({
      type: z.literal("typewriter"),
      speed: z
        .number({ error: "Typewriter effect speed must be a number." })
        .finite("Typewriter effect speed must be finite.")
        .positive("Typewriter effect speed must be greater than 0."),
    })
    .strict();

  return {
    baseEffectSchema,
    shakeEffectSchema,
    zoomEffectSchema,
    blurEffectSchema,
    flashEffectSchema,
    pivotRotateEffectSchema,
    colorSwapEffectSchema,
    panEffectSchema,
    translateEffectSchema,
    opacityEffectSchema,
    typewriterEffectSchema,
    effectSchema: z.discriminatedUnion("type", [
      shakeEffectSchema,
      zoomEffectSchema,
      blurEffectSchema,
      flashEffectSchema,
      pivotRotateEffectSchema,
      colorSwapEffectSchema,
      panEffectSchema,
      translateEffectSchema,
      opacityEffectSchema,
      typewriterEffectSchema,
    ]),
  };
};

const inputEffectSchemas = createEffectSchemas(InputTimeExpressionV1Schema);
const renderEffectSchemas = createEffectSchemas(RenderTimeV1Schema);

export const InputBaseEffectV1Schema = inputEffectSchemas.baseEffectSchema;
export const InputShakeEffectV1Schema = inputEffectSchemas.shakeEffectSchema;
export const InputZoomEffectV1Schema = inputEffectSchemas.zoomEffectSchema;
export const InputBlurEffectV1Schema = inputEffectSchemas.blurEffectSchema;
export const InputFlashEffectV1Schema = inputEffectSchemas.flashEffectSchema;
export const InputPivotRotateEffectV1Schema = inputEffectSchemas.pivotRotateEffectSchema;
export const InputColorSwapEffectV1Schema = inputEffectSchemas.colorSwapEffectSchema;
export const InputPanEffectV1Schema = inputEffectSchemas.panEffectSchema;
export const InputTranslateEffectV1Schema = inputEffectSchemas.translateEffectSchema;
export const InputOpacityEffectV1Schema = inputEffectSchemas.opacityEffectSchema;
export const InputTypewriterEffectV1Schema = inputEffectSchemas.typewriterEffectSchema;
export const InputEffectV1Schema = inputEffectSchemas.effectSchema;

export const RenderBaseEffectV1Schema = renderEffectSchemas.baseEffectSchema;
export const RenderShakeEffectV1Schema = renderEffectSchemas.shakeEffectSchema;
export const RenderZoomEffectV1Schema = renderEffectSchemas.zoomEffectSchema;
export const RenderBlurEffectV1Schema = renderEffectSchemas.blurEffectSchema;
export const RenderFlashEffectV1Schema = renderEffectSchemas.flashEffectSchema;
export const RenderPivotRotateEffectV1Schema = renderEffectSchemas.pivotRotateEffectSchema;
export const RenderColorSwapEffectV1Schema = renderEffectSchemas.colorSwapEffectSchema;
export const RenderPanEffectV1Schema = renderEffectSchemas.panEffectSchema;
export const RenderTranslateEffectV1Schema = renderEffectSchemas.translateEffectSchema;
export const RenderOpacityEffectV1Schema = renderEffectSchemas.opacityEffectSchema;
export const RenderTypewriterEffectV1Schema = renderEffectSchemas.typewriterEffectSchema;
export const RenderEffectV1Schema = renderEffectSchemas.effectSchema;

export type InputBaseEffectV1 = z.infer<typeof InputBaseEffectV1Schema>;
export type InputShakeEffectV1 = z.infer<typeof InputShakeEffectV1Schema>;
export type InputZoomEffectV1 = z.infer<typeof InputZoomEffectV1Schema>;
export type InputBlurEffectV1 = z.infer<typeof InputBlurEffectV1Schema>;
export type InputFlashEffectV1 = z.infer<typeof InputFlashEffectV1Schema>;
export type InputPivotRotateEffectV1 = z.infer<typeof InputPivotRotateEffectV1Schema>;
export type InputColorSwapEffectV1 = z.infer<typeof InputColorSwapEffectV1Schema>;
export type InputPanEffectV1 = z.infer<typeof InputPanEffectV1Schema>;
export type InputTranslateEffectV1 = z.infer<typeof InputTranslateEffectV1Schema>;
export type InputOpacityEffectV1 = z.infer<typeof InputOpacityEffectV1Schema>;
export type InputTypewriterEffectV1 = z.infer<typeof InputTypewriterEffectV1Schema>;
export type InputEffectV1 = z.infer<typeof InputEffectV1Schema>;

export type RenderBaseEffectV1 = z.infer<typeof RenderBaseEffectV1Schema>;
export type RenderShakeEffectV1 = z.infer<typeof RenderShakeEffectV1Schema>;
export type RenderZoomEffectV1 = z.infer<typeof RenderZoomEffectV1Schema>;
export type RenderBlurEffectV1 = z.infer<typeof RenderBlurEffectV1Schema>;
export type RenderFlashEffectV1 = z.infer<typeof RenderFlashEffectV1Schema>;
export type RenderPivotRotateEffectV1 = z.infer<typeof RenderPivotRotateEffectV1Schema>;
export type RenderColorSwapEffectV1 = z.infer<typeof RenderColorSwapEffectV1Schema>;
export type RenderPanEffectV1 = z.infer<typeof RenderPanEffectV1Schema>;
export type RenderTranslateEffectV1 = z.infer<typeof RenderTranslateEffectV1Schema>;
export type RenderOpacityEffectV1 = z.infer<typeof RenderOpacityEffectV1Schema>;
export type RenderTypewriterEffectV1 = z.infer<typeof RenderTypewriterEffectV1Schema>;
export type RenderEffectV1 = z.infer<typeof RenderEffectV1Schema>;

export const BaseEffectV1Schema = RenderBaseEffectV1Schema;
export const ShakeEffectV1Schema = RenderShakeEffectV1Schema;
export const ZoomEffectV1Schema = RenderZoomEffectV1Schema;
export const BlurEffectV1Schema = RenderBlurEffectV1Schema;
export const FlashEffectV1Schema = RenderFlashEffectV1Schema;
export const PivotRotateEffectV1Schema = RenderPivotRotateEffectV1Schema;
export const ColorSwapEffectV1Schema = RenderColorSwapEffectV1Schema;
export const PanEffectV1Schema = RenderPanEffectV1Schema;
export const TranslateEffectV1Schema = RenderTranslateEffectV1Schema;
export const OpacityEffectV1Schema = RenderOpacityEffectV1Schema;
export const TypewriterEffectV1Schema = RenderTypewriterEffectV1Schema;
export const EffectV1Schema = RenderEffectV1Schema;

export type EasingV1 = z.infer<typeof EasingV1Schema>;
export type BaseEffectV1 = RenderBaseEffectV1;
export type ShakeEffectV1 = RenderShakeEffectV1;
export type ZoomEffectV1 = RenderZoomEffectV1;
export type BlurEffectV1 = RenderBlurEffectV1;
export type FlashEffectV1 = RenderFlashEffectV1;
export type PivotRotateEffectV1 = RenderPivotRotateEffectV1;
export type ColorSwapEffectV1 = RenderColorSwapEffectV1;
export type PanEffectV1 = RenderPanEffectV1;
export type TranslateEffectV1 = RenderTranslateEffectV1;
export type OpacityEffectV1 = RenderOpacityEffectV1;
export type TypewriterEffectV1 = RenderTypewriterEffectV1;
export type EffectV1 = RenderEffectV1;

export const HexColorSchema = HexColorV1Schema;
export const EasingSchema = EasingV1Schema;
export const BaseEffectSchema = RenderBaseEffectV1Schema;
export const ShakeEffectSchema = RenderShakeEffectV1Schema;
export const ZoomEffectSchema = RenderZoomEffectV1Schema;
export const BlurEffectSchema = RenderBlurEffectV1Schema;
export const FlashEffectSchema = RenderFlashEffectV1Schema;
export const PivotRotateEffectSchema = RenderPivotRotateEffectV1Schema;
export const ColorSwapEffectSchema = RenderColorSwapEffectV1Schema;
export const PanEffectSchema = RenderPanEffectV1Schema;
export const TranslateEffectSchema = RenderTranslateEffectV1Schema;
export const OpacityEffectSchema = RenderOpacityEffectV1Schema;
export const TypewriterEffectSchema = RenderTypewriterEffectV1Schema;
export const EffectSchema = RenderEffectV1Schema;

export type Easing = EasingV1;
export type BaseEffect = RenderBaseEffectV1;
export type ShakeEffect = RenderShakeEffectV1;
export type ZoomEffect = RenderZoomEffectV1;
export type BlurEffect = RenderBlurEffectV1;
export type FlashEffect = RenderFlashEffectV1;
export type PivotRotateEffect = RenderPivotRotateEffectV1;
export type ColorSwapEffect = RenderColorSwapEffectV1;
export type PanEffect = RenderPanEffectV1;
export type TranslateEffect = RenderTranslateEffectV1;
export type OpacityEffect = RenderOpacityEffectV1;
export type TypewriterEffect = RenderTypewriterEffectV1;
export type Effect = RenderEffectV1;
