import { z } from "zod";

export const LayoutTokenV1Schema = z.enum([
  "stage.center",
  "safe.title",
  "safe.caption",
  "safe.action",
  "upper.third",
  "lower.third",
]);

export const LayoutAnchorV1Schema = z.enum([
  "topLeft",
  "topCenter",
  "topRight",
  "centerLeft",
  "center",
  "centerRight",
  "bottomLeft",
  "bottomCenter",
  "bottomRight",
]);

export const LayoutPositionV1Schema = z
  .object({
    token: LayoutTokenV1Schema,
    anchor: LayoutAnchorV1Schema.default("center"),
    offsetX: z
      .number({ error: "Layout position offsetX must be a number." })
      .finite("Layout position offsetX must be finite.")
      .default(0),
    offsetY: z
      .number({ error: "Layout position offsetY must be a number." })
      .finite("Layout position offsetY must be finite.")
      .default(0),
  })
  .strict();

export type LayoutTokenV1 = z.infer<typeof LayoutTokenV1Schema>;
export type LayoutAnchorV1 = z.infer<typeof LayoutAnchorV1Schema>;
export type LayoutPositionV1 = z.infer<typeof LayoutPositionV1Schema>;

export const LayoutTokenSchema = LayoutTokenV1Schema;
export const LayoutAnchorSchema = LayoutAnchorV1Schema;
export const LayoutPositionSchema = LayoutPositionV1Schema;

export type LayoutToken = LayoutTokenV1;
export type LayoutAnchor = LayoutAnchorV1;
export type LayoutPosition = LayoutPositionV1;
