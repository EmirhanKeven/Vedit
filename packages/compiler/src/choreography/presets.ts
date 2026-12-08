import type { ScenePacingPresetV1 } from "@vedit/contracts";

import type { SceneChoreographyValues } from "./types.js";

type BaseChoreographyValues = Pick<
  SceneChoreographyValues,
  | "introSec"
  | "headerDelaySec"
  | "headerEnterSec"
  | "itemEnterSec"
  | "itemGapSec"
  | "itemHoldSec"
  | "settleSec"
  | "finalHoldSec"
  | "outroSec"
  | "motionScale"
  | "effectIntensity"
  | "groupSize"
>;

export const LONG_FORM_CHOREOGRAPHY_PRESETS: Record<
  Exclude<ScenePacingPresetV1, "custom">,
  BaseChoreographyValues
> = {
  very_slow: {
    introSec: 0.9,
    headerDelaySec: 0.4,
    headerEnterSec: 0.8,
    itemEnterSec: 0.9,
    itemGapSec: 1.8,
    itemHoldSec: 1.4,
    settleSec: 0.45,
    finalHoldSec: 3,
    outroSec: 0.9,
    motionScale: 1,
    effectIntensity: 0.9,
    groupSize: 2,
  },
  slow: {
    introSec: 0.7,
    headerDelaySec: 0.3,
    headerEnterSec: 0.7,
    itemEnterSec: 0.75,
    itemGapSec: 1.35,
    itemHoldSec: 1,
    settleSec: 0.35,
    finalHoldSec: 2.4,
    outroSec: 0.8,
    motionScale: 1,
    effectIntensity: 0.85,
    groupSize: 2,
  },
  normal: {
    introSec: 0.5,
    headerDelaySec: 0.2,
    headerEnterSec: 0.55,
    itemEnterSec: 0.65,
    itemGapSec: 0.9,
    itemHoldSec: 0.7,
    settleSec: 0.3,
    finalHoldSec: 1.8,
    outroSec: 0.65,
    motionScale: 1,
    effectIntensity: 0.8,
    groupSize: 2,
  },
  fast: {
    introSec: 0.3,
    headerDelaySec: 0.1,
    headerEnterSec: 0.4,
    itemEnterSec: 0.45,
    itemGapSec: 0.45,
    itemHoldSec: 0.35,
    settleSec: 0.2,
    finalHoldSec: 1,
    outroSec: 0.45,
    motionScale: 1,
    effectIntensity: 0.75,
    groupSize: 2,
  },
};

export const MINIMUM_COMPRESSED_CHOREOGRAPHY: BaseChoreographyValues = {
  introSec: 0.15,
  headerDelaySec: 0.1,
  headerEnterSec: 0.25,
  itemEnterSec: 0.3,
  itemGapSec: 0.25,
  itemHoldSec: 0.35,
  settleSec: 0.12,
  finalHoldSec: 0.75,
  outroSec: 0.3,
  motionScale: 0.5,
  effectIntensity: 0,
  groupSize: 2,
};

