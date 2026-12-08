import { createCompilerError } from "../errors.js";
import type { ResolvedSceneChoreography } from "./types.js";

const TIMING_FIELDS = [
  "introSec",
  "headerDelaySec",
  "headerEnterSec",
  "itemEnterSec",
  "itemGapSec",
  "itemHoldSec",
  "settleSec",
  "finalHoldSec",
  "outroSec",
  "initialHoldSec",
  "titleDelaySec",
  "titleEnterSec",
  "movementDelaySec",
  "movementDurationSec",
  "numberDelaySec",
  "numberEnterSec",
  "subtitleDelaySec",
  "statDelaySec",
  "labelDelaySec",
  "supportDelaySec",
  "quoteDelaySec",
  "attributionDelaySec",
  "sourceDelaySec",
] as const;

export const validateResolvedChoreography = (
  sceneId: string,
  choreography: ResolvedSceneChoreography,
): void => {
  for (const field of TIMING_FIELDS) {
    const value = choreography[field];
    if (!Number.isFinite(value) || value < 0) {
      throw createCompilerError(
        "INVALID_CHOREOGRAPHY",
        `Scene "${sceneId}" choreography.${field} must be finite and >= 0.`,
        `script.${sceneId}.choreography.${field}`,
      );
    }
  }

  if (
    !Number.isFinite(choreography.motionScale) ||
    choreography.motionScale < 0.5 ||
    choreography.motionScale > 2
  ) {
    throw createCompilerError(
      "INVALID_CHOREOGRAPHY",
      `Scene "${sceneId}" motionScale must be between 0.5 and 2.`,
      `script.${sceneId}.choreography.motionScale`,
    );
  }

  if (
    !Number.isFinite(choreography.effectIntensity) ||
    choreography.effectIntensity < 0 ||
    choreography.effectIntensity > 1.5
  ) {
    throw createCompilerError(
      "INVALID_CHOREOGRAPHY",
      `Scene "${sceneId}" effectIntensity must be between 0 and 1.5.`,
      `script.${sceneId}.choreography.effectIntensity`,
    );
  }
};

export const assertChoreographyEndFits = (input: {
  sceneId: string;
  sceneDurationSec: number;
  latestContentEndSec: number;
  choreography: ResolvedSceneChoreography;
}): void => {
  const latestAllowedSec =
    input.sceneDurationSec - input.choreography.finalHoldSec - input.choreography.outroSec;
  if (input.latestContentEndSec > latestAllowedSec + 1e-6) {
    throw createCompilerError(
      "CHOREOGRAPHY_DURATION_EXCEEDED",
      `Scene "${input.sceneId}" staged choreography ends at ${input.latestContentEndSec.toFixed(2)}s, after the latest readable end ${latestAllowedSec.toFixed(2)}s.`,
      `script.${input.sceneId}.choreography`,
      {
        sceneId: input.sceneId,
        sceneDurationSec: input.sceneDurationSec,
        requiredDurationSec:
          input.latestContentEndSec +
          input.choreography.finalHoldSec +
          input.choreography.outroSec,
      },
    );
  }
};

export const fitChoreographyStages = <
  TStages extends Record<string, number>,
>(input: {
  sceneId: string;
  sceneDurationSec: number;
  choreography: ResolvedSceneChoreography;
  stages: TStages;
}): TStages => {
  const latestStageSec = Math.max(0, ...Object.values(input.stages));
  const latestAllowedSec = Math.max(
    0,
    input.sceneDurationSec -
      input.choreography.finalHoldSec -
      input.choreography.outroSec,
  );

  if (
    latestStageSec <= latestAllowedSec + 1e-6 ||
    input.choreography.durationFit === "strict"
  ) {
    assertChoreographyEndFits({
      sceneId: input.sceneId,
      sceneDurationSec: input.sceneDurationSec,
      latestContentEndSec: latestStageSec,
      choreography: input.choreography,
    });
    return input.stages;
  }

  const ratio =
    latestStageSec <= 1e-9 ? 1 : latestAllowedSec / latestStageSec;
  return Object.fromEntries(
    Object.entries(input.stages).map(([key, value]) => [key, value * ratio]),
  ) as TStages;
};
