import { z } from "zod";

import { AssetIdV1Schema } from "./assets.js";
import { ExplainedSequenceContentV1Schema } from "./explained.js";
import {
  SceneStyleV1Schema,
  type SceneStyleV1,
} from "./scene-style.js";

export { SceneStyleV1Schema } from "./scene-style.js";
export type { SceneStyleV1 } from "./scene-style.js";

export const ScenePresetTypeV1Schema = z.enum([
  "broll_cycle",
  "cinematic_image_pan",
  "impact_text",
  "stat_bomb",
  "quote_card",
  "bullet_stack",
  "chapter_card",
  "desk_drop",
]);

export const ScriptSceneDurationV1Schema = z.union([
  z
    .number({ error: "Script scene duration must be a number." })
    .finite("Script scene duration must be finite.")
    .positive("Script scene duration must be greater than 0."),
  z.literal("voiceover"),
]);

export const ScenePacingPresetV1Schema = z.enum([
  "very_slow",
  "slow",
  "normal",
  "fast",
  "custom",
]);

export const SceneRevealModeV1Schema = z.enum([
  "sequential",
  "grouped",
  "all_at_once",
]);

export const SceneDurationFitV1Schema = z.enum(["strict", "compress"]);

export const ScriptDefaultsV1Schema = z
  .object({
    style: SceneStyleV1Schema.optional(),
    pacing: ScenePacingPresetV1Schema.optional(),
    revealMode: SceneRevealModeV1Schema.optional(),
    durationFit: SceneDurationFitV1Schema.optional(),
  })
  .strict();

export const SceneEnterMotionV1Schema = z.enum([
  "fade_in",
  "scale_fade_in",
  "slide_up",
  "slide_down",
  "slide_left",
  "slide_right",
  "card_drop",
  "stat_reveal",
  "quote_reveal",
  "chapter_reveal",
]);

const NonNegativeChoreographySecV1Schema = z
  .number({ error: "Choreography timing values must be numbers." })
  .finite("Choreography timing values must be finite.")
  .min(0, "Choreography timing values cannot be negative.");

export const SceneChoreographyV1Schema = z
  .object({
    introSec: NonNegativeChoreographySecV1Schema.optional(),
    headerDelaySec: NonNegativeChoreographySecV1Schema.optional(),
    headerEnterSec: NonNegativeChoreographySecV1Schema.optional(),
    itemEnterSec: NonNegativeChoreographySecV1Schema.optional(),
    itemGapSec: NonNegativeChoreographySecV1Schema.optional(),
    itemHoldSec: NonNegativeChoreographySecV1Schema.optional(),
    settleSec: NonNegativeChoreographySecV1Schema.optional(),
    finalHoldSec: NonNegativeChoreographySecV1Schema.optional(),
    outroSec: NonNegativeChoreographySecV1Schema.optional(),
    initialHoldSec: NonNegativeChoreographySecV1Schema.optional(),
    titleDelaySec: NonNegativeChoreographySecV1Schema.optional(),
    titleEnterSec: NonNegativeChoreographySecV1Schema.optional(),
    movementDelaySec: NonNegativeChoreographySecV1Schema.optional(),
    movementDurationSec: NonNegativeChoreographySecV1Schema.optional(),
    numberDelaySec: NonNegativeChoreographySecV1Schema.optional(),
    numberEnterSec: NonNegativeChoreographySecV1Schema.optional(),
    subtitleDelaySec: NonNegativeChoreographySecV1Schema.optional(),
    statDelaySec: NonNegativeChoreographySecV1Schema.optional(),
    labelDelaySec: NonNegativeChoreographySecV1Schema.optional(),
    supportDelaySec: NonNegativeChoreographySecV1Schema.optional(),
    quoteDelaySec: NonNegativeChoreographySecV1Schema.optional(),
    attributionDelaySec: NonNegativeChoreographySecV1Schema.optional(),
    sourceDelaySec: NonNegativeChoreographySecV1Schema.optional(),
    enterMotion: SceneEnterMotionV1Schema.optional(),
    groupSize: z
      .number({ error: "Choreography groupSize must be a number." })
      .int("Choreography groupSize must be an integer.")
      .min(1, "Choreography groupSize must be at least 1.")
      .max(6, "Choreography groupSize cannot exceed 6.")
      .optional(),
    motionScale: z
      .number({ error: "Choreography motionScale must be a number." })
      .finite("Choreography motionScale must be finite.")
      .min(0.5, "Choreography motionScale cannot be less than 0.5.")
      .max(2, "Choreography motionScale cannot be greater than 2.")
      .optional(),
    effectIntensity: z
      .number({ error: "Choreography effectIntensity must be a number." })
      .finite("Choreography effectIntensity must be finite.")
      .min(0, "Choreography effectIntensity cannot be negative.")
      .max(1.5, "Choreography effectIntensity cannot be greater than 1.5.")
      .optional(),
  })
  .strict();

export const SceneTransitionV1Schema = z
  .object({
    type: z.enum(["cut", "crossfade", "fade_through_black"], {
      error: "Scene transition type must be cut, crossfade, or fade_through_black.",
    }),
    durationSec: z
      .number({ error: "Scene transition durationSec must be a number." })
      .finite("Scene transition durationSec must be finite.")
      .min(0, "Scene transition durationSec cannot be negative.")
      .optional(),
  })
  .strict();

export const SceneOverrideV1Schema = z
  .object({
    phrase: z
      .string({ error: "Scene override phrase must be a string." })
      .min(1, "Scene override phrase cannot be empty."),
    scene: z
      .object({
        type: ScenePresetTypeV1Schema,
        duration: z
          .number({ error: "Override scene duration must be a number." })
          .finite("Override scene duration must be finite.")
          .positive("Override scene duration must be greater than 0.")
          .optional(),
      })
      .passthrough(),
  })
  .strict();

export const AvatarSceneMixinV1Schema = z
  .object({
    type: z.literal("avatar"),
    assetId: AssetIdV1Schema,
    position: z.enum(["left", "right", "center"]).default("right"),
  })
  .strict();

export const SourceBadgeSceneMixinV1Schema = z
  .object({
    type: z.literal("source_badge"),
    label: z
      .string({ error: "Source badge label must be a string." })
      .min(1, "Source badge label cannot be empty."),
  })
  .strict();

export const WatermarkSceneMixinV1Schema = z
  .object({
    type: z.literal("watermark"),
    text: z
      .string({ error: "Watermark text must be a string." })
      .min(1, "Watermark text cannot be empty."),
  })
  .strict();

export const ProgressSceneMixinV1Schema = z
  .object({
    type: z.literal("progress"),
    label: z.string({ error: "Progress label must be a string." }).optional(),
  })
  .strict();

export const SceneMixinV1Schema = z.discriminatedUnion("type", [
  AvatarSceneMixinV1Schema,
  SourceBadgeSceneMixinV1Schema,
  WatermarkSceneMixinV1Schema,
  ProgressSceneMixinV1Schema,
]);

const BaseScriptSceneV1Schema = z
  .object({
    id: z
      .string({ error: "Script scene id must be a string." })
      .min(1, "Script scene id cannot be empty."),
    voiceover: z
      .string({ error: "Script scene voiceover must be a string." })
      .min(1, "Script scene voiceover cannot be empty.")
      .optional(),
    duration: ScriptSceneDurationV1Schema,
    gapBeforeSec: z
      .number({ error: "Script scene gapBeforeSec must be a number." })
      .finite("Script scene gapBeforeSec must be finite.")
      .min(0, "Script scene gapBeforeSec cannot be negative.")
      .optional(),
    gapAfterSec: z
      .number({ error: "Script scene gapAfterSec must be a number." })
      .finite("Script scene gapAfterSec must be finite.")
      .min(0, "Script scene gapAfterSec cannot be negative.")
      .optional(),
    leadInSec: z
      .number({ error: "Script scene leadInSec must be a number." })
      .finite("Script scene leadInSec must be finite.")
      .min(0, "Script scene leadInSec cannot be negative.")
      .optional(),
    trailOutSec: z
      .number({ error: "Script scene trailOutSec must be a number." })
      .finite("Script scene trailOutSec must be finite.")
      .min(0, "Script scene trailOutSec cannot be negative.")
      .optional(),
    transitionToNext: SceneTransitionV1Schema.optional(),
    pacing: ScenePacingPresetV1Schema.optional(),
    revealMode: SceneRevealModeV1Schema.optional(),
    durationFit: SceneDurationFitV1Schema.optional(),
    choreography: SceneChoreographyV1Schema.optional(),
    style: SceneStyleV1Schema.optional(),
    overrides: z.array(SceneOverrideV1Schema).default([]),
    mixins: z.array(SceneMixinV1Schema).default([]),
  })
  .strict();

export const BrollCycleScriptSceneV1Schema = BaseScriptSceneV1Schema.extend({
  type: z.literal("broll_cycle"),
  assetIds: z
    .array(AssetIdV1Schema, { error: "broll_cycle assetIds must be an array of asset ids." })
    .min(1, "broll_cycle requires at least one asset id."),
  title: z.string({ error: "broll_cycle title must be a string." }).optional(),
}).strict();

export const CinematicImagePanScriptSceneV1Schema = BaseScriptSceneV1Schema.extend({
  type: z.literal("cinematic_image_pan"),
  assetId: AssetIdV1Schema,
  title: z.string({ error: "cinematic_image_pan title must be a string." }).optional(),
  subtitle: z.string({ error: "cinematic_image_pan subtitle must be a string." }).optional(),
  keyword: z.string({ error: "cinematic_image_pan keyword must be a string." }).optional(),
  motion: z.enum(["push_in", "pull_out"]).optional(),
  motionMode: z.enum(["single_pass", "two_stage", "looped"]).optional(),
  focalPoint: z.enum(["center", "top", "bottom", "left", "right"]).optional(),
}).strict();

export const ImpactTextScriptSceneV1Schema = BaseScriptSceneV1Schema.extend({
  type: z.literal("impact_text"),
  text: z
    .string({ error: "impact_text text must be a string." })
    .min(1, "impact_text text cannot be empty."),
  accentPhrase: z.string({ error: "impact_text accentPhrase must be a string." }).optional(),
  backgroundPulse: z.boolean({ error: "impact_text backgroundPulse must be a boolean." }).optional(),
}).strict();

export const StatBombScriptSceneV1Schema = BaseScriptSceneV1Schema.extend({
  type: z.literal("stat_bomb"),
  stat: z
    .string({ error: "stat_bomb stat must be a string." })
    .min(1, "stat_bomb stat cannot be empty."),
  label: z.string({ error: "stat_bomb label must be a string." }).optional(),
  supportingText: z.string({ error: "stat_bomb supportingText must be a string." }).optional(),
  statRevealStyle: z.enum(["impact", "clean", "soft"]).optional(),
}).strict();

export const QuoteCardScriptSceneV1Schema = BaseScriptSceneV1Schema.extend({
  type: z.literal("quote_card"),
  quote: z
    .string({ error: "quote_card quote must be a string." })
    .min(1, "quote_card quote cannot be empty."),
  attribution: z.string({ error: "quote_card attribution must be a string." }).optional(),
  source: z.string({ error: "quote_card source must be a string." }).optional(),
  backgroundAssetId: AssetIdV1Schema.optional(),
  quoteRevealMode: z.enum(["fade", "line_reveal", "typewriter"]).optional(),
  quoteRevealSpeed: z
    .number({ error: "quote_card quoteRevealSpeed must be a number." })
    .finite("quote_card quoteRevealSpeed must be finite.")
    .min(0.25, "quote_card quoteRevealSpeed must be at least 0.25.")
    .max(120, "quote_card quoteRevealSpeed cannot exceed 120.")
    .optional(),
}).strict();

export const BulletStackScriptSceneV1Schema = BaseScriptSceneV1Schema.extend({
  type: z.literal("bullet_stack"),
  bullets: z
    .array(
      z
        .string({ error: "bullet_stack bullets must be strings." })
        .min(1, "bullet_stack bullet cannot be empty."),
    )
    .min(1, "bullet_stack requires at least one bullet.")
    .max(5, "bullet_stack supports up to five bullets in Phase 5A."),
}).strict();

export const ChapterCardScriptSceneV1Schema = BaseScriptSceneV1Schema.extend({
  type: z.literal("chapter_card"),
  chapter: z
    .string({ error: "chapter_card chapter must be a string." })
    .min(1, "chapter_card chapter cannot be empty."),
  title: z
    .string({ error: "chapter_card title must be a string." })
    .min(1, "chapter_card title cannot be empty."),
  subtitle: z.string({ error: "chapter_card subtitle must be a string." }).optional(),
}).strict();

export const DeskDropItemV1Schema = z
  .object({
    assetId: AssetIdV1Schema,
    label: z
      .string({ error: "desk_drop item label must be a string." })
      .min(1, "desk_drop item label cannot be empty."),
    delayAfterSec: NonNegativeChoreographySecV1Schema.optional(),
    enterMotion: z
      .enum(["card_drop", "slide_up", "scale_fade_in"])
      .optional(),
  })
  .strict();

export const DeskDropScriptSceneV1Schema = BaseScriptSceneV1Schema.extend({
  type: z.literal("desk_drop"),
  title: z.string({ error: "desk_drop title must be a string." }).optional(),
  backgroundAssetId: AssetIdV1Schema.optional(),
  accumulationMode: z.enum(["accumulate", "replace"]).optional(),
  items: z
    .array(DeskDropItemV1Schema, { error: "desk_drop items must be an array." })
    .min(1, "desk_drop requires at least one item.")
    .max(6, "desk_drop supports up to six items in Phase 5A."),
}).strict();

export const ScenePresetScriptSceneV1Schema = z.discriminatedUnion("type", [
  BrollCycleScriptSceneV1Schema,
  CinematicImagePanScriptSceneV1Schema,
  ImpactTextScriptSceneV1Schema,
  StatBombScriptSceneV1Schema,
  QuoteCardScriptSceneV1Schema,
  BulletStackScriptSceneV1Schema,
  ChapterCardScriptSceneV1Schema,
  DeskDropScriptSceneV1Schema,
]);

export const ExplainedSequenceScriptSceneV1Schema = BaseScriptSceneV1Schema.omit({
  leadInSec: true,
  trailOutSec: true,
  transitionToNext: true,
  pacing: true,
  revealMode: true,
  durationFit: true,
  choreography: true,
  overrides: true,
  mixins: true,
})
  .extend({
    type: z.literal("explained_sequence"),
    focusOrder: z
      .array(
        z
          .string({ error: "explained_sequence focusOrder entries must be strings." })
          .min(1, "explained_sequence focusOrder entries cannot be empty."),
      )
      .min(2, "explained_sequence focusOrder must contain at least two item ids.")
      .optional(),
    sequence: ExplainedSequenceContentV1Schema,
  })
  .strict();

export const ScriptSceneV1Schema = z.discriminatedUnion("type", [
  BrollCycleScriptSceneV1Schema,
  CinematicImagePanScriptSceneV1Schema,
  ImpactTextScriptSceneV1Schema,
  StatBombScriptSceneV1Schema,
  QuoteCardScriptSceneV1Schema,
  BulletStackScriptSceneV1Schema,
  ChapterCardScriptSceneV1Schema,
  DeskDropScriptSceneV1Schema,
  ExplainedSequenceScriptSceneV1Schema,
]);

export type ScenePresetTypeV1 = z.infer<typeof ScenePresetTypeV1Schema>;
export type ScriptSceneDurationV1 = z.infer<typeof ScriptSceneDurationV1Schema>;
export type ScenePacingPresetV1 = z.infer<typeof ScenePacingPresetV1Schema>;
export type SceneRevealModeV1 = z.infer<typeof SceneRevealModeV1Schema>;
export type SceneDurationFitV1 = z.infer<typeof SceneDurationFitV1Schema>;
export type ScriptDefaultsV1 = z.infer<typeof ScriptDefaultsV1Schema>;
export type SceneEnterMotionV1 = z.infer<typeof SceneEnterMotionV1Schema>;
export type SceneChoreographyV1 = z.infer<typeof SceneChoreographyV1Schema>;
export type SceneTransitionV1 = z.infer<typeof SceneTransitionV1Schema>;
export type SceneOverrideV1 = z.infer<typeof SceneOverrideV1Schema>;
export type SceneMixinV1 = z.infer<typeof SceneMixinV1Schema>;
export type BrollCycleScriptSceneV1 = z.infer<typeof BrollCycleScriptSceneV1Schema>;
export type CinematicImagePanScriptSceneV1 = z.infer<typeof CinematicImagePanScriptSceneV1Schema>;
export type ImpactTextScriptSceneV1 = z.infer<typeof ImpactTextScriptSceneV1Schema>;
export type StatBombScriptSceneV1 = z.infer<typeof StatBombScriptSceneV1Schema>;
export type QuoteCardScriptSceneV1 = z.infer<typeof QuoteCardScriptSceneV1Schema>;
export type BulletStackScriptSceneV1 = z.infer<typeof BulletStackScriptSceneV1Schema>;
export type ChapterCardScriptSceneV1 = z.infer<typeof ChapterCardScriptSceneV1Schema>;
export type DeskDropItemV1 = z.infer<typeof DeskDropItemV1Schema>;
export type DeskDropScriptSceneV1 = z.infer<typeof DeskDropScriptSceneV1Schema>;
export type ScenePresetScriptSceneV1 = z.infer<typeof ScenePresetScriptSceneV1Schema>;
export type ExplainedSequenceScriptSceneV1 = z.infer<
  typeof ExplainedSequenceScriptSceneV1Schema
>;
export type ScriptSceneV1 = z.infer<typeof ScriptSceneV1Schema>;

export const ScenePresetTypeSchema = ScenePresetTypeV1Schema;
export const SceneStyleSchema = SceneStyleV1Schema;
export const ScriptSceneDurationSchema = ScriptSceneDurationV1Schema;
export const ScriptDefaultsSchema = ScriptDefaultsV1Schema;
export const SceneTransitionSchema = SceneTransitionV1Schema;
export const SceneOverrideSchema = SceneOverrideV1Schema;
export const SceneMixinSchema = SceneMixinV1Schema;
export const ScriptSceneSchema = ScriptSceneV1Schema;

export type ScenePresetType = ScenePresetTypeV1;
export type SceneStyle = SceneStyleV1;
export type ScriptSceneDuration = ScriptSceneDurationV1;
export type ScriptDefaults = ScriptDefaultsV1;
export type SceneTransition = SceneTransitionV1;
export type SceneOverride = SceneOverrideV1;
export type SceneMixin = SceneMixinV1;
export type ScriptScene = ScriptSceneV1;
