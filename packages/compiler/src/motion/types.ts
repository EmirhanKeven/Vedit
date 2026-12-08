import type { InputEffectV1 } from "@vedit/contracts";

import type { SceneTheme } from "../themes/index.js";

export type MotionPresetName =
  | "fade_in"
  | "fade_out"
  | "scale_fade_in"
  | "slide_up"
  | "slide_down"
  | "slide_left"
  | "slide_right"
  | "cinematic_push_in"
  | "cinematic_pull_out"
  | "card_drop"
  | "soft_settle"
  | "stat_reveal"
  | "quote_reveal"
  | "chapter_reveal";

export type MotionPresetDefinition = {
  durationMultiplier: number;
  distance?: number;
  scaleFrom?: number;
  scaleTo?: number;
};

export type ResolveMotionInput = {
  id: string;
  preset: MotionPresetName;
  startSec: number;
  endSec?: number;
  theme: SceneTheme;
};

export type ResolvedMotion = {
  preset: MotionPresetName;
  startSec: number;
  endSec: number;
  effects: InputEffectV1[];
};

