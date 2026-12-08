import { z } from "zod";

export const TimeReferenceV1Schema = z
  .string({ error: "Time reference must be a string." })
  .min(1, "Time reference cannot be empty.");

export const InputAbsoluteTimeV1Schema = z
  .object({
    type: z.literal("absolute"),
    sec: z
      .number({ error: "Absolute time seconds must be a number." })
      .finite("Absolute time seconds must be finite.")
      .min(0, "Absolute time seconds cannot be negative."),
  })
  .strict();

export const InputRelativeTimeV1Schema = z
  .object({
    type: z.literal("relative"),
    ref: TimeReferenceV1Schema,
    offsetSec: z
      .number({ error: "Relative time offsetSec must be a number." })
      .finite("Relative time offsetSec must be finite."),
  })
  .strict();

export const InputEventTimeV1Schema = z
  .object({
    type: z.literal("event"),
    ref: TimeReferenceV1Schema,
    offsetSec: z
      .number({ error: "Event time offsetSec must be a number." })
      .finite("Event time offsetSec must be finite."),
  })
  .strict();

export const InputBeatTimeV1Schema = z
  .object({
    type: z.literal("beat"),
    beat: z
      .number({ error: "Beat time beat must be a number." })
      .finite("Beat time beat must be finite.")
      .min(0, "Beat time beat cannot be negative."),
    offsetSec: z
      .number({ error: "Beat time offsetSec must be a number." })
      .finite("Beat time offsetSec must be finite.")
      .default(0),
  })
  .strict();

export const InputMarkerTimeV1Schema = z
  .object({
    type: z.literal("marker"),
    markerId: TimeReferenceV1Schema,
    offsetSec: z
      .number({ error: "Marker time offsetSec must be a number." })
      .finite("Marker time offsetSec must be finite.")
      .default(0),
  })
  .strict();

export const InputPreviousTimeV1Schema = z
  .object({
    type: z.literal("previous"),
    anchor: z.enum(["start", "end"], {
      error: "Previous time anchor must be one of: start, end.",
    }),
    offsetSec: z
      .number({ error: "Previous time offsetSec must be a number." })
      .finite("Previous time offsetSec must be finite.")
      .default(0),
  })
  .strict();

export const InputTimeExpressionV1Schema = z.discriminatedUnion("type", [
  InputAbsoluteTimeV1Schema,
  InputRelativeTimeV1Schema,
  InputEventTimeV1Schema,
  InputBeatTimeV1Schema,
  InputMarkerTimeV1Schema,
  InputPreviousTimeV1Schema,
]);

export const RenderTimeV1Schema = InputAbsoluteTimeV1Schema;

export type InputAbsoluteTimeV1 = z.infer<typeof InputAbsoluteTimeV1Schema>;
export type InputRelativeTimeV1 = z.infer<typeof InputRelativeTimeV1Schema>;
export type InputEventTimeV1 = z.infer<typeof InputEventTimeV1Schema>;
export type InputBeatTimeV1 = z.infer<typeof InputBeatTimeV1Schema>;
export type InputMarkerTimeV1 = z.infer<typeof InputMarkerTimeV1Schema>;
export type InputPreviousTimeV1 = z.infer<typeof InputPreviousTimeV1Schema>;
export type InputTimeExpressionV1 = z.infer<typeof InputTimeExpressionV1Schema>;
export type RenderTimeV1 = z.infer<typeof RenderTimeV1Schema>;

export const AbsoluteTimeV1Schema = RenderTimeV1Schema;
export const RelativeTimeV1Schema = InputRelativeTimeV1Schema;
export const EventTimeV1Schema = InputEventTimeV1Schema;
export const TimeExpressionV1Schema = InputTimeExpressionV1Schema;

export type AbsoluteTimeV1 = RenderTimeV1;
export type RelativeTimeV1 = InputRelativeTimeV1;
export type EventTimeV1 = InputEventTimeV1;
export type TimeExpressionV1 = InputTimeExpressionV1;

export const TimeReferenceSchema = TimeReferenceV1Schema;
export const AbsoluteTimeSchema = RenderTimeV1Schema;
export const RelativeTimeSchema = InputRelativeTimeV1Schema;
export const EventTimeSchema = InputEventTimeV1Schema;
export const TimeExpressionSchema = InputTimeExpressionV1Schema;

export type AbsoluteTime = RenderTimeV1;
export type RelativeTime = InputRelativeTimeV1;
export type EventTime = InputEventTimeV1;
export type TimeExpression = InputTimeExpressionV1;
