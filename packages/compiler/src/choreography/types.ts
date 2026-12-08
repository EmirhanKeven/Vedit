import type {
  SceneChoreographyV1,
  SceneDurationFitV1,
  SceneEnterMotionV1,
  ScenePacingPresetV1,
  ScenePresetTypeV1,
  SceneRevealModeV1,
} from "@vedit/contracts";

export type ChoreographySceneType = Extract<
  ScenePresetTypeV1,
  | "desk_drop"
  | "cinematic_image_pan"
  | "chapter_card"
  | "quote_card"
  | "stat_bomb"
  | "bullet_stack"
  | "impact_text"
  | "broll_cycle"
>;

export type SceneChoreographyValues = {
  introSec: number;
  headerDelaySec: number;
  headerEnterSec: number;
  itemEnterSec: number;
  itemGapSec: number;
  itemHoldSec: number;
  settleSec: number;
  finalHoldSec: number;
  outroSec: number;
  initialHoldSec: number;
  titleDelaySec: number;
  titleEnterSec: number;
  movementDelaySec: number;
  movementDurationSec: number;
  numberDelaySec: number;
  numberEnterSec: number;
  subtitleDelaySec: number;
  statDelaySec: number;
  labelDelaySec: number;
  supportDelaySec: number;
  quoteDelaySec: number;
  attributionDelaySec: number;
  sourceDelaySec: number;
  groupSize: number;
  motionScale: number;
  effectIntensity: number;
  enterMotion?: SceneEnterMotionV1;
};

export type ThemeChoreographyConfig = {
  defaultPacing: Exclude<ScenePacingPresetV1, "custom">;
  scenes?: Partial<
    Record<ChoreographySceneType, Partial<SceneChoreographyValues>>
  >;
};

export type ResolveSceneChoreographyInput = {
  sceneId: string;
  sceneType: ChoreographySceneType;
  sceneDurationSec: number;
  itemCount: number;
  includeHeader: boolean;
  pacing?: ScenePacingPresetV1;
  revealMode?: SceneRevealModeV1;
  durationFit?: SceneDurationFitV1;
  choreography?: SceneChoreographyV1;
  theme?: ThemeChoreographyConfig;
};

export type ResolvedSceneChoreography = SceneChoreographyValues & {
  pacing: ScenePacingPresetV1;
  revealMode: SceneRevealModeV1;
  durationFit: SceneDurationFitV1;
  requiredDurationSec: number;
  compressed: boolean;
};

export type RevealGroupTiming = {
  groupIndex: number;
  itemIndexes: number[];
  startSec: number;
  enterEndSec: number;
  settleEndSec: number;
  holdEndSec: number;
};

export type RevealSchedule = {
  groups: RevealGroupTiming[];
  finalHoldStartSec: number;
  outroStartSec: number;
  requiredDurationSec: number;
};
