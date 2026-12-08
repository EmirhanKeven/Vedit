import type { MotionPresetDefinition, MotionPresetName } from "./types.js";

export const motionPresetRegistry: Record<MotionPresetName, MotionPresetDefinition> = {
  fade_in: { durationMultiplier: 1 },
  fade_out: { durationMultiplier: 1 },
  scale_fade_in: { durationMultiplier: 1.15, scaleFrom: 0.94, scaleTo: 1 },
  slide_up: { durationMultiplier: 1, distance: 8 },
  slide_down: { durationMultiplier: 1, distance: 8 },
  slide_left: { durationMultiplier: 1, distance: 8 },
  slide_right: { durationMultiplier: 1, distance: 8 },
  cinematic_push_in: { durationMultiplier: 1, scaleFrom: 1.04, scaleTo: 1.14 },
  cinematic_pull_out: { durationMultiplier: 1, scaleFrom: 1.14, scaleTo: 1.04 },
  card_drop: { durationMultiplier: 1.2, distance: 14, scaleFrom: 0.9, scaleTo: 1 },
  soft_settle: { durationMultiplier: 1.35, distance: 3, scaleFrom: 1.025, scaleTo: 1 },
  stat_reveal: { durationMultiplier: 1.25, distance: 5, scaleFrom: 0.76, scaleTo: 1 },
  quote_reveal: { durationMultiplier: 1.2, distance: 4 },
  chapter_reveal: { durationMultiplier: 1.35, distance: 5, scaleFrom: 0.96, scaleTo: 1 },
};

