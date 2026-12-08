import type { SceneChoreographyV1 } from "@vedit/contracts";

import { createCompilerError } from "../errors.js";
import {
  LONG_FORM_CHOREOGRAPHY_PRESETS,
  MINIMUM_COMPRESSED_CHOREOGRAPHY,
} from "./presets.js";
import type {
  ResolveSceneChoreographyInput,
  ResolvedSceneChoreography,
  RevealSchedule,
  SceneChoreographyValues,
} from "./types.js";
import { validateResolvedChoreography } from "./validate-choreography.js";

const getGroupCount = (
  itemCount: number,
  revealMode: ResolvedSceneChoreography["revealMode"],
  groupSize: number,
): number => {
  if (itemCount <= 0) {
    return 0;
  }
  if (revealMode === "all_at_once") {
    return 1;
  }
  if (revealMode === "grouped") {
    return Math.ceil(itemCount / groupSize);
  }
  return itemCount;
};

export const createRevealSchedule = (input: {
  itemCount: number;
  includeHeader: boolean;
  choreography: ResolvedSceneChoreography;
}): RevealSchedule => {
  const { choreography } = input;
  const groupCount = getGroupCount(
    input.itemCount,
    choreography.revealMode,
    choreography.groupSize,
  );
  const groups: RevealSchedule["groups"] = [];
  let cursorSec =
    choreography.introSec +
    (input.includeHeader
      ? choreography.headerDelaySec + choreography.headerEnterSec
      : 0);

  for (let groupIndex = 0; groupIndex < groupCount; groupIndex += 1) {
    const firstItemIndex =
      choreography.revealMode === "sequential"
        ? groupIndex
        : groupIndex * choreography.groupSize;
    const groupItemCount =
      choreography.revealMode === "all_at_once"
        ? input.itemCount
        : choreography.revealMode === "grouped"
          ? Math.min(choreography.groupSize, input.itemCount - firstItemIndex)
          : 1;
    const itemIndexes = Array.from(
      { length: groupItemCount },
      (_, index) => firstItemIndex + index,
    );
    const startSec = cursorSec;
    const enterEndSec = startSec + choreography.itemEnterSec;
    const settleEndSec = enterEndSec + choreography.settleSec;
    const holdEndSec = settleEndSec + choreography.itemHoldSec;

    groups.push({
      groupIndex,
      itemIndexes,
      startSec,
      enterEndSec,
      settleEndSec,
      holdEndSec,
    });
    cursorSec =
      holdEndSec + (groupIndex < groupCount - 1 ? choreography.itemGapSec : 0);
  }

  const finalHoldStartSec = cursorSec;
  const outroStartSec = finalHoldStartSec + choreography.finalHoldSec;
  return {
    groups,
    finalHoldStartSec,
    outroStartSec,
    requiredDurationSec: outroStartSec + choreography.outroSec,
  };
};

export const calculateMinimumSceneDuration = (input: {
  itemCount: number;
  includeHeader: boolean;
  choreography: ResolvedSceneChoreography;
}): number => createRevealSchedule(input).requiredDurationSec;

const expandValues = (
  base: ReturnType<typeof getBasePreset>,
  overrides: SceneChoreographyV1 | undefined,
): SceneChoreographyValues => {
  const merged = { ...base, ...overrides } as typeof base &
    SceneChoreographyV1;
  const motionScale = merged.motionScale ?? base.motionScale;
  const { enterMotion, ...timingValues } = merged;
  return {
    ...timingValues,
    headerEnterSec: merged.headerEnterSec * motionScale,
    itemEnterSec: merged.itemEnterSec * motionScale,
    settleSec: merged.settleSec * motionScale,
    outroSec: merged.outroSec * motionScale,
    initialHoldSec: overrides?.initialHoldSec ?? merged.introSec,
    titleDelaySec: overrides?.titleDelaySec ?? merged.headerDelaySec,
    titleEnterSec:
      (overrides?.titleEnterSec ?? merged.headerEnterSec) * motionScale,
    movementDelaySec:
      overrides?.movementDelaySec ?? Math.max(0.2, merged.itemGapSec * 0.5),
    movementDurationSec: overrides?.movementDurationSec ?? 0,
    numberDelaySec: overrides?.numberDelaySec ?? merged.introSec,
    numberEnterSec:
      (overrides?.numberEnterSec ?? merged.headerEnterSec) * motionScale,
    subtitleDelaySec: overrides?.subtitleDelaySec ?? merged.itemGapSec,
    statDelaySec: overrides?.statDelaySec ?? merged.introSec,
    labelDelaySec: overrides?.labelDelaySec ?? merged.itemGapSec,
    supportDelaySec:
      overrides?.supportDelaySec ?? merged.itemGapSec + merged.itemHoldSec,
    quoteDelaySec: overrides?.quoteDelaySec ?? merged.headerDelaySec,
    attributionDelaySec:
      overrides?.attributionDelaySec ?? merged.itemGapSec + merged.itemHoldSec,
    sourceDelaySec: overrides?.sourceDelaySec ?? merged.itemGapSec,
    ...(enterMotion ? { enterMotion } : {}),
  };
};

const getBasePreset = (
  pacing: ResolveSceneChoreographyInput["pacing"],
) => LONG_FORM_CHOREOGRAPHY_PRESETS[pacing === "custom" ? "normal" : pacing ?? "normal"];

const compressValues = (
  values: SceneChoreographyValues,
  input: ResolveSceneChoreographyInput,
  targetDurationSec: number,
): SceneChoreographyValues => {
  const floorValues = expandValues(MINIMUM_COMPRESSED_CHOREOGRAPHY, {
    motionScale: values.motionScale,
    effectIntensity: values.effectIntensity,
    groupSize: values.groupSize,
  });
  const provisional = {
    ...values,
    pacing: input.pacing ?? input.theme?.defaultPacing ?? "normal",
    revealMode: input.revealMode ?? "sequential",
    durationFit: input.durationFit ?? "compress",
    requiredDurationSec: 0,
    compressed: true,
  } satisfies ResolvedSceneChoreography;
  const floor = {
    ...provisional,
    ...floorValues,
  };
  const floorDurationSec = calculateMinimumSceneDuration({
    itemCount: input.itemCount,
    includeHeader: input.includeHeader,
    choreography: floor,
  });

  if (floorDurationSec > targetDurationSec + 1e-6) {
    throw createCompilerError(
      "CHOREOGRAPHY_DURATION_EXCEEDED",
      `Scene "${input.sceneId}" cannot fit ${input.itemCount} item(s) within ${targetDurationSec.toFixed(2)}s without violating readable timing floors.`,
      `script.${input.sceneId}.choreography`,
      {
        sceneId: input.sceneId,
        sceneDurationSec: targetDurationSec,
        requiredDurationSec: floorDurationSec,
        itemCount: input.itemCount,
        pacing: provisional.pacing,
        suggestedMinimumDurationSec: floorDurationSec,
      },
    );
  }

  const originalDurationSec = calculateMinimumSceneDuration({
    itemCount: input.itemCount,
    includeHeader: input.includeHeader,
    choreography: provisional,
  });
  const denominator = Math.max(1e-9, originalDurationSec - floorDurationSec);
  const ratio = Math.max(
    0,
    Math.min(1, (targetDurationSec - floorDurationSec) / denominator),
  );
  const compressed = { ...values };
  const flexibleFields = [
    "introSec",
    "headerDelaySec",
    "headerEnterSec",
    "itemEnterSec",
    "itemGapSec",
    "itemHoldSec",
    "settleSec",
    "finalHoldSec",
    "outroSec",
  ] as const;

  for (const field of flexibleFields) {
    compressed[field] =
      floorValues[field] + (values[field] - floorValues[field]) * ratio;
  }
  compressed.initialHoldSec =
    input.choreography?.initialHoldSec ?? compressed.introSec;
  compressed.titleDelaySec =
    input.choreography?.titleDelaySec ?? compressed.headerDelaySec;
  compressed.titleEnterSec =
    input.choreography?.titleEnterSec !== undefined
      ? input.choreography.titleEnterSec * compressed.motionScale
      : compressed.headerEnterSec;
  compressed.movementDelaySec =
    input.choreography?.movementDelaySec ??
    Math.max(0.2, compressed.itemGapSec * 0.5);
  compressed.numberDelaySec =
    input.choreography?.numberDelaySec ?? compressed.introSec;
  compressed.numberEnterSec =
    input.choreography?.numberEnterSec !== undefined
      ? input.choreography.numberEnterSec * compressed.motionScale
      : compressed.headerEnterSec;
  compressed.subtitleDelaySec =
    input.choreography?.subtitleDelaySec ?? compressed.itemGapSec;
  compressed.statDelaySec =
    input.choreography?.statDelaySec ?? compressed.introSec;
  compressed.labelDelaySec =
    input.choreography?.labelDelaySec ?? compressed.itemGapSec;
  compressed.supportDelaySec =
    input.choreography?.supportDelaySec ??
    compressed.itemGapSec + compressed.itemHoldSec;
  compressed.quoteDelaySec =
    input.choreography?.quoteDelaySec ?? compressed.headerDelaySec;
  compressed.attributionDelaySec =
    input.choreography?.attributionDelaySec ??
    compressed.itemGapSec + compressed.itemHoldSec;
  compressed.sourceDelaySec =
    input.choreography?.sourceDelaySec ?? compressed.itemGapSec;
  return compressed;
};

export const resolveSceneChoreography = (
  input: ResolveSceneChoreographyInput,
): ResolvedSceneChoreography => {
  const explicitPacing = input.pacing;
  const selectedPacing =
    explicitPacing ?? input.theme?.defaultPacing ?? "normal";
  const basePreset = getBasePreset(selectedPacing);
  const themeSceneDefaults =
    explicitPacing === undefined
      ? input.theme?.scenes?.[input.sceneType]
      : undefined;
  let values = expandValues(
    { ...basePreset, ...themeSceneDefaults },
    input.choreography,
  );
  const revealMode = input.revealMode ?? "sequential";
  const durationFit = input.durationFit ?? "compress";
  let resolved: ResolvedSceneChoreography = {
    ...values,
    pacing: selectedPacing,
    revealMode,
    durationFit,
    requiredDurationSec: 0,
    compressed: false,
  };
  let requiredDurationSec = calculateMinimumSceneDuration({
    itemCount: input.itemCount,
    includeHeader: input.includeHeader,
    choreography: resolved,
  });

  if (requiredDurationSec > input.sceneDurationSec + 1e-6) {
    if (durationFit === "strict") {
      throw createCompilerError(
        "CHOREOGRAPHY_DURATION_EXCEEDED",
        `Scene "${input.sceneId}" requires ${requiredDurationSec.toFixed(2)}s for ${input.itemCount} item(s), but duration is ${input.sceneDurationSec.toFixed(2)}s.`,
        `script.${input.sceneId}.choreography`,
        {
          sceneId: input.sceneId,
          sceneDurationSec: input.sceneDurationSec,
          requiredDurationSec,
          itemCount: input.itemCount,
          pacing: selectedPacing,
          suggestedMinimumDurationSec: requiredDurationSec,
        },
      );
    }

    values = compressValues(values, input, input.sceneDurationSec);
    resolved = { ...resolved, ...values, compressed: true };
    requiredDurationSec = calculateMinimumSceneDuration({
      itemCount: input.itemCount,
      includeHeader: input.includeHeader,
      choreography: resolved,
    });
  }

  resolved.requiredDurationSec = requiredDurationSec;
  validateResolvedChoreography(input.sceneId, resolved);
  return resolved;
};
