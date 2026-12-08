import { z } from "zod";

import { AssetIdV1Schema } from "./assets.js";
import { HexColorV1Schema } from "./effects.js";
import { SceneStyleV1Schema } from "./scene-style.js";
import { OutputTargetIdV1Schema } from "./targets.js";

export const ExplainedOverviewLayoutV1Schema = z.enum([
  "grid",
  "two_row_grid",
  "horizontal_strip",
]);

export const ExplainedOverviewItemStyleV1Schema = z.enum([
  "circle_portrait_label",
  "basic_card",
]);

export const ExplainedFocusAnchorModeV1Schema = z.enum([
  "hidden",
  "small_left",
  "small_top_left",
]);

export const ExplainedFocusDisplayModeV1Schema = z.enum([
  "badge_top_left",
  "inline_anchor",
]);

export const ExplainedFocusBadgeShapeV1Schema = z.enum([
  "circle",
  "square",
]);

export const ExplainedOverviewVisualShapeV1Schema = z.enum([
  "circle",
  "square",
]);

export const ExplainedOverviewTitleDuringZoomV1Schema = z.enum([
  "fade_before_zoom",
  "fade_before_focus",
  "screen_fixed",
  "board",
]);

export const ExplainedComparisonBridgeModeV1Schema = z.enum([
  "arrow",
  "text",
  "none",
]);

export const ExplainedOverviewCardOverrideV1Schema = z
  .object({
    borderColor: HexColorV1Schema.optional(),
    backgroundColor: HexColorV1Schema.optional(),
    objectPosition: z
      .string({ error: "Overview card objectPosition must be a string." })
      .min(1, "Overview card objectPosition cannot be empty.")
      .optional(),
    borderWidth: z
      .number({ error: "Overview card borderWidth must be a number." })
      .finite("Overview card borderWidth must be finite.")
      .min(0, "Overview card borderWidth cannot be negative.")
      .max(16, "Overview card borderWidth cannot exceed 16.")
      .optional(),
  })
  .strict();

export const ExplainedStoryRegionV1Schema = z.enum([
  "anchor_left",
  "anchor_center",
  "anchor_corner",
  "canvas_center",
  "canvas_right",
  "canvas_top",
  "canvas_bottom",
  "subtitle_lane",
]);

export const ExplainedBeatLifetimeV1Schema = z.enum([
  "accumulate",
  "replace",
  "temporary",
]);

const NonNegativeBeatSecV1Schema = z
  .number({ error: "Explained beat timing must be a number." })
  .finite("Explained beat timing must be finite.")
  .min(0, "Explained beat timing cannot be negative.");

export const ExplainedBeatTimingV1Schema = z
  .object({
    delaySec: NonNegativeBeatSecV1Schema.default(0),
    enterSec: NonNegativeBeatSecV1Schema.default(0.3),
    holdSec: NonNegativeBeatSecV1Schema.default(1.1),
    exitSec: NonNegativeBeatSecV1Schema.default(0.25),
  })
  .strict()
  .default({
    delaySec: 0,
    enterSec: 0.3,
    holdSec: 1.1,
    exitSec: 0.25,
  });

const BaseExplainedBeatShape = {
  id: z
    .string({ error: "Explained beat id must be a string." })
    .min(1, "Explained beat id cannot be empty."),
  region: ExplainedStoryRegionV1Schema.optional(),
  timing: ExplainedBeatTimingV1Schema,
  lifetime: ExplainedBeatLifetimeV1Schema.default("replace"),
};

const ShortBeatTextV1Schema = z
  .string({ error: "Explained beat text must be a string." })
  .min(1, "Explained beat text cannot be empty.")
  .max(240, "Explained beat text cannot exceed 240 characters.");

const ExplainedVisualItemV1Schema = z
  .object({
    assetId: AssetIdV1Schema,
    label: z
      .string({ error: "Explained visual label must be a string." })
      .min(1, "Explained visual label cannot be empty.")
      .max(72, "Explained visual label cannot exceed 72 characters.")
      .optional(),
  })
  .strict();

export const SubjectRevealExplainedBeatV1Schema = z
  .object({
    ...BaseExplainedBeatShape,
    type: z.literal("subject_reveal"),
    assetId: AssetIdV1Schema,
    label: z.string().min(1).max(72).optional(),
  })
  .strict();

export const SupportCaptionExplainedBeatV1Schema = z
  .object({
    ...BaseExplainedBeatShape,
    type: z.literal("support_caption"),
    text: ShortBeatTextV1Schema,
  })
  .strict();

export const ConceptLinkExplainedBeatV1Schema = z
  .object({
    ...BaseExplainedBeatShape,
    type: z.literal("concept_link"),
    fromRegion: ExplainedStoryRegionV1Schema,
    toRegion: ExplainedStoryRegionV1Schema,
    label: z.string().min(1).max(72).optional(),
  })
  .strict();

export const MiniExampleExplainedBeatV1Schema = z
  .object({
    ...BaseExplainedBeatShape,
    type: z.literal("mini_example"),
    assetId: AssetIdV1Schema,
    label: z.string().min(1).max(72).optional(),
  })
  .strict();

export const ImageTripletExplainedBeatV1Schema = z
  .object({
    ...BaseExplainedBeatShape,
    type: z.literal("image_triplet"),
    items: z
      .array(ExplainedVisualItemV1Schema)
      .length(3, "image_triplet requires exactly three visual items."),
  })
  .strict();

export const ComparisonPairExplainedBeatV1Schema = z
  .object({
    ...BaseExplainedBeatShape,
    type: z.literal("comparison_pair"),
    left: ExplainedVisualItemV1Schema,
    right: ExplainedVisualItemV1Schema,
    versusLabel: z.string().min(1).max(32).optional(),
    bridgeMode: ExplainedComparisonBridgeModeV1Schema.optional(),
  })
  .strict();

export const TakeawayExplainedBeatV1Schema = z
  .object({
    ...BaseExplainedBeatShape,
    type: z.literal("takeaway"),
    text: ShortBeatTextV1Schema,
  })
  .strict();

export const SubtitleLineExplainedBeatV1Schema = z
  .object({
    ...BaseExplainedBeatShape,
    type: z.literal("subtitle_line"),
    text: z
      .string({ error: "Subtitle line text must be a string." })
      .min(1, "Subtitle line text cannot be empty.")
      .max(180, "Subtitle line text cannot exceed 180 characters."),
  })
  .strict();

export const ExplainedItemBeatV1Schema = z.discriminatedUnion("type", [
  SubjectRevealExplainedBeatV1Schema,
  SupportCaptionExplainedBeatV1Schema,
  ConceptLinkExplainedBeatV1Schema,
  MiniExampleExplainedBeatV1Schema,
  ImageTripletExplainedBeatV1Schema,
  ComparisonPairExplainedBeatV1Schema,
  TakeawayExplainedBeatV1Schema,
  SubtitleLineExplainedBeatV1Schema,
]);

export const ExplainedItemV1Schema = z
  .object({
    id: z
      .string({ error: "Explained item id must be a string." })
      .min(1, "Explained item id cannot be empty."),
    title: z
      .string({ error: "Explained item title must be a string." })
      .min(1, "Explained item title cannot be empty."),
    summary: z
      .string({ error: "Explained item summary must be a string." })
      .min(1, "Explained item summary cannot be empty."),
    number: z.union([z.string().min(1), z.number().finite()]).optional(),
    overviewAssetId: AssetIdV1Schema,
    focusAssetId: AssetIdV1Schema.optional(),
    accentColor: HexColorV1Schema.optional(),
    overviewCard: ExplainedOverviewCardOverrideV1Schema.optional(),
    beats: z.array(ExplainedItemBeatV1Schema).default([]),
  })
  .strict()
  .superRefine((item, context) => {
    const ids = new Set<string>();
    item.beats.forEach((beat, index) => {
      if (ids.has(beat.id)) {
        context.addIssue({
          code: "custom",
          path: ["beats", index, "id"],
          message: `Explained beat id "${beat.id}" must be unique within item "${item.id}".`,
        });
      }
      ids.add(beat.id);
    });
  });

const PositiveMacroDurationV1Schema = z
  .number({ error: "Explained macro duration must be a number." })
  .finite("Explained macro duration must be finite.")
  .positive("Explained macro duration must be greater than 0.");

const CameraArrivalHoldSecV1Schema = z
  .number({ error: "cameraArrivalHoldSec must be a number." })
  .finite("cameraArrivalHoldSec must be finite.")
  .min(0, "cameraArrivalHoldSec cannot be negative.")
  .max(3, "cameraArrivalHoldSec cannot exceed 3 seconds.");

export const ExplainedMacroDurationsV1Schema = z
  .object({
    introSec: PositiveMacroDurationV1Schema.default(3),
    overviewSec: PositiveMacroDurationV1Schema.default(4),
    focusTransitionSec: PositiveMacroDurationV1Schema.default(1.1),
    itemFocusSec: PositiveMacroDurationV1Schema.default(4),
    returnSec: PositiveMacroDurationV1Schema.default(1),
    slideSec: PositiveMacroDurationV1Schema.default(1.1),
    finalOverviewSec: PositiveMacroDurationV1Schema.default(4),
  })
  .strict()
  .default({
    introSec: 3,
    overviewSec: 4,
    focusTransitionSec: 1.1,
    itemFocusSec: 4,
    returnSec: 1,
    slideSec: 1.1,
    finalOverviewSec: 4,
  });

const ExplainedSequenceContentV1BaseSchema = z
  .object({
    title: z
      .string({ error: "Explained video title must be a string." })
      .min(1, "Explained video title cannot be empty."),
    subtitle: z
      .string({ error: "Explained video subtitle must be a string." })
      .min(1, "Explained video subtitle cannot be empty.")
      .optional(),
    overviewLayout: ExplainedOverviewLayoutV1Schema.default("two_row_grid"),
    overviewItemStyle:
      ExplainedOverviewItemStyleV1Schema.default("circle_portrait_label"),
    overviewVisualShape: ExplainedOverviewVisualShapeV1Schema.optional(),
    overviewTitleDuringZoom:
      ExplainedOverviewTitleDuringZoomV1Schema.default("fade_before_focus"),
    focusDisplayMode:
      ExplainedFocusDisplayModeV1Schema.default("badge_top_left"),
    focusBadgeShape: ExplainedFocusBadgeShapeV1Schema.default("circle"),
    focusBadgeProgress: z.boolean().default(true),
    focusAnchorMode:
      ExplainedFocusAnchorModeV1Schema.default("small_left"),
    returnToOverviewBetweenItems: z.boolean().default(true),
    cameraArrivalHoldSec: CameraArrivalHoldSecV1Schema.default(0.5),
    comparisonBridgeMode:
      ExplainedComparisonBridgeModeV1Schema.default("arrow"),
    items: z
      .array(ExplainedItemV1Schema)
      .min(2, "Explained videos require at least two items.")
      .max(12, "Explained videos support at most twelve items in Phase 5C-EX.1."),
    durations: ExplainedMacroDurationsV1Schema,
  })
  .strict();

const validateExplainedItemIds = (
  video: { items: ExplainedItemV1[] },
  context: z.RefinementCtx,
): void => {
    const ids = new Set<string>();
    video.items.forEach((item, index) => {
      if (ids.has(item.id)) {
        context.addIssue({
          code: "custom",
          path: ["items", index, "id"],
          message: `Explained item id "${item.id}" must be unique.`,
        });
      }
      ids.add(item.id);
    });
};

export const ExplainedSequenceContentV1Schema =
  ExplainedSequenceContentV1BaseSchema.superRefine(validateExplainedItemIds);

export const ExplainedVideoV1Schema = z
  .object({
    type: z.literal("explained_video"),
    targetId: OutputTargetIdV1Schema.optional(),
    theme: SceneStyleV1Schema.default("default"),
    ...ExplainedSequenceContentV1BaseSchema.shape,
  })
  .strict()
  .superRefine(validateExplainedItemIds);

export type ExplainedOverviewLayoutV1 = z.infer<
  typeof ExplainedOverviewLayoutV1Schema
>;
export type ExplainedOverviewItemStyleV1 = z.infer<
  typeof ExplainedOverviewItemStyleV1Schema
>;
export type ExplainedFocusAnchorModeV1 = z.infer<
  typeof ExplainedFocusAnchorModeV1Schema
>;
export type ExplainedFocusDisplayModeV1 = z.infer<
  typeof ExplainedFocusDisplayModeV1Schema
>;
export type ExplainedFocusBadgeShapeV1 = z.infer<
  typeof ExplainedFocusBadgeShapeV1Schema
>;
export type ExplainedOverviewVisualShapeV1 = z.infer<
  typeof ExplainedOverviewVisualShapeV1Schema
>;
export type ExplainedOverviewTitleDuringZoomV1 = z.infer<
  typeof ExplainedOverviewTitleDuringZoomV1Schema
>;
export type ExplainedComparisonBridgeModeV1 = z.infer<
  typeof ExplainedComparisonBridgeModeV1Schema
>;
export type ExplainedOverviewCardOverrideV1 = z.infer<
  typeof ExplainedOverviewCardOverrideV1Schema
>;
export type ExplainedStoryRegionV1 = z.infer<
  typeof ExplainedStoryRegionV1Schema
>;
export type ExplainedBeatLifetimeV1 = z.infer<
  typeof ExplainedBeatLifetimeV1Schema
>;
export type ExplainedBeatTimingV1 = z.infer<
  typeof ExplainedBeatTimingV1Schema
>;
export type ExplainedItemBeatV1 = z.infer<
  typeof ExplainedItemBeatV1Schema
>;
export type ExplainedItemV1 = z.infer<typeof ExplainedItemV1Schema>;
export type ExplainedSequenceContentV1 = z.infer<
  typeof ExplainedSequenceContentV1Schema
>;
export type ExplainedMacroDurationsV1 = z.infer<
  typeof ExplainedMacroDurationsV1Schema
>;
export type ExplainedVideoV1 = z.infer<typeof ExplainedVideoV1Schema>;
