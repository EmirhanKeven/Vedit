import {
  RenderProjectV1Schema,
  type InputProjectV1,
  type InputTimeExpressionV1,
  type RenderProjectV1,
  type RenderTimeV1,
} from "@vedit/contracts";

import { createCompilerError } from "../errors.js";
import { findLayerById, findMarkerById } from "./references.js";

type TimingTarget = {
  start?: InputTimeExpressionV1 | undefined;
  end?: InputTimeExpressionV1 | undefined;
  durationSec?: number | undefined;
};

type TimingContainer = {
  label: string;
  target: TimingTarget;
  previousTarget?: TimingTarget;
};

const createAbsoluteTime = (sec: number): RenderTimeV1 => ({
  type: "absolute",
  sec,
});

const assertPositiveDuration = (startSec: number, endSec: number, context: string): void => {
  if (endSec <= startSec) {
    throw createCompilerError(
      "INVALID_DURATION",
      `${context} end (${endSec}s) must be greater than start (${startSec}s).`,
    );
  }
};

const getBeatTimestamp = (
  beatIndex: number,
  project: InputProjectV1,
  context: string,
): number => {
  if (!Number.isFinite(beatIndex) || beatIndex < 0) {
    throw createCompilerError(
      "TIMING_REFERENCE_NOT_FOUND",
      `${context} references invalid beat index ${beatIndex}. Beat indices must be finite and >= 0.`,
    );
  }

  const lowerBeatIndex = Math.floor(beatIndex);
  const upperBeatIndex = Math.ceil(beatIndex);
  const lowerBeatSec = project.beatMap?.beatsSec[lowerBeatIndex];

  if (lowerBeatSec === undefined) {
    throw createCompilerError(
      "TIMING_REFERENCE_NOT_FOUND",
      `${context} references beat index ${beatIndex}, but beatMap.beatsSec has no value for beat ${lowerBeatIndex}.`,
    );
  }

  if (lowerBeatIndex === upperBeatIndex) {
    return lowerBeatSec;
  }

  const upperBeatSec = project.beatMap?.beatsSec[upperBeatIndex];
  if (upperBeatSec === undefined) {
    throw createCompilerError(
      "TIMING_REFERENCE_NOT_FOUND",
      `${context} references beat index ${beatIndex}, but beatMap.beatsSec has no value for beat ${upperBeatIndex}.`,
    );
  }

  const interpolation = beatIndex - lowerBeatIndex;
  return lowerBeatSec + (upperBeatSec - lowerBeatSec) * interpolation;
};

const getTimingContainers = (project: InputProjectV1): TimingContainer[] => {
  const containers: TimingContainer[] = [];

  for (const layer of project.layers) {
    const previousTarget = containers.at(-1)?.target;
    containers.push({
      label: `layer "${layer.id}"`,
      target: layer,
      ...(previousTarget ? { previousTarget } : {}),
    });

    for (const effect of layer.effects) {
      const previousEffectTarget = containers.at(-1)?.target;
      containers.push({
        label:
          "id" in effect
            ? `effect "${effect.id}" on layer "${layer.id}"`
            : `effect "${effect.type}" on layer "${layer.id}"`,
        target: effect,
        ...(previousEffectTarget ? { previousTarget: previousEffectTarget } : {}),
      });
    }
  }

  return containers;
};

const resolveBeatLikeTime = (
  expression: InputTimeExpressionV1,
  project: InputProjectV1,
  context: string,
): InputTimeExpressionV1 => {
  if (expression.type === "beat") {
    return createAbsoluteTime(getBeatTimestamp(expression.beat, project, context) + expression.offsetSec);
  }

  if (expression.type !== "event") {
    return expression;
  }

  if (!project.beatMap) {
    throw createCompilerError(
      "TIMING_REFERENCE_NOT_FOUND",
      `${context} uses event timing "${expression.ref}" but project.beatMap is missing.`,
    );
  }

  const match = /^beat_(\d+(?:\.\d+)?)$/.exec(expression.ref);
  if (!match) {
    throw createCompilerError(
      "TIMING_REFERENCE_NOT_FOUND",
      `${context} uses invalid event reference "${expression.ref}". Expected format "beat_<index>" or "beat_<fractionalIndex>".`,
    );
  }

  const beatIndex = Number(match[1]);
  const beatSec = getBeatTimestamp(beatIndex, project, context);

  return createAbsoluteTime(beatSec + expression.offsetSec);
};

const resolveMarkerTime = (
  expression: InputTimeExpressionV1,
  project: InputProjectV1,
  context: string,
): InputTimeExpressionV1 => {
  if (expression.type !== "marker") {
    return expression;
  }

  const marker = findMarkerById(project, expression.markerId);
  if (!marker) {
    throw createCompilerError(
      "TIMING_REFERENCE_NOT_FOUND",
      `${context} references missing marker "${expression.markerId}".`,
    );
  }

  if (marker.time.type !== "absolute") {
    throw createCompilerError(
      "TIMING_CYCLE",
      `${context} references marker "${expression.markerId}" before that marker was resolved.`,
    );
  }

  return createAbsoluteTime(marker.time.sec + expression.offsetSec);
};

const resolveRelativeTime = (
  expression: InputTimeExpressionV1,
  project: InputProjectV1,
  context: string,
): InputTimeExpressionV1 => {
  if (expression.type !== "relative") {
    return expression;
  }

  const match = /^(.+)\.(start|end)$/.exec(expression.ref);
  if (!match) {
    throw createCompilerError(
      "TIMING_REFERENCE_NOT_FOUND",
      `${context} uses invalid relative reference "${expression.ref}". Expected format "<layerId>.start" or "<layerId>.end".`,
    );
  }

  const layerId = match[1];
  const anchor = match[2] as "start" | "end";
  if (!layerId) {
    throw createCompilerError(
      "TIMING_REFERENCE_NOT_FOUND",
      `${context} uses invalid relative reference "${expression.ref}".`,
    );
  }

  const referencedLayer = findLayerById(project, layerId);

  if (!referencedLayer) {
    throw createCompilerError(
      "TIMING_REFERENCE_NOT_FOUND",
      `${context} references missing layer "${layerId}" in "${expression.ref}".`,
    );
  }

  const referencedTime = referencedLayer[anchor];
  if (!referencedTime || referencedTime.type !== "absolute") {
    throw createCompilerError(
      "TIMING_CYCLE",
      `${context} references "${expression.ref}" before it was resolved to absolute time. Check ordering or cycles.`,
    );
  }

  return createAbsoluteTime(referencedTime.sec + expression.offsetSec);
};

const resolvePreviousTime = (
  expression: InputTimeExpressionV1,
  previousTarget: TimingTarget | undefined,
  context: string,
): InputTimeExpressionV1 => {
  if (expression.type !== "previous") {
    return expression;
  }

  if (!previousTarget) {
    throw createCompilerError(
      "INVALID_PREVIOUS_REFERENCE",
      `${context} uses previous timing but there is no previous timing target.`,
    );
  }

  const referencedTime = previousTarget[expression.anchor];
  if (!referencedTime || referencedTime.type !== "absolute") {
    throw createCompilerError(
      "INVALID_PREVIOUS_REFERENCE",
      `${context} references previous.${expression.anchor} before it was resolved.`,
    );
  }

  return createAbsoluteTime(referencedTime.sec + expression.offsetSec);
};

const inferEndFromDuration = (container: TimingContainer): void => {
  if (container.target.end || container.target.durationSec === undefined) {
    return;
  }

  if (!container.target.start || container.target.start.type !== "absolute") {
    throw createCompilerError(
      "INVALID_DURATION",
      `${container.label} uses durationSec but start is not resolved to absolute time.`,
    );
  }

  container.target.end = createAbsoluteTime(container.target.start.sec + container.target.durationSec);
};

const assertResolvedDurations = (containers: TimingContainer[]): void => {
  for (const container of containers) {
    if (container.target.start?.type === "absolute" && container.target.end?.type === "absolute") {
      assertPositiveDuration(container.target.start.sec, container.target.end.sec, container.label);
    }
  }
};

const stripInputOnlyLayerFields = (project: InputProjectV1) => {
  const {
    scenes,
    scriptDefaults,
    script,
    explainedVideo,
    targets,
    selectedTargetId,
    ...renderProject
  } = project;

  return {
    ...renderProject,
    layers: project.layers.map((layer) => {
      const { durationSec, ...renderLayer } = layer as typeof layer & { durationSec?: number };
      return renderLayer;
    }),
  };
};

export const resolveTiming = (project: InputProjectV1): RenderProjectV1 => {
  const clonedProject = structuredClone(project);

  for (const marker of clonedProject.markers) {
    marker.time = resolveBeatLikeTime(marker.time, clonedProject, `marker "${marker.id}" time`);
  }

  const containers = getTimingContainers(clonedProject);

  for (const container of containers) {
    if (container.target.start) {
      container.target.start = resolveBeatLikeTime(container.target.start, clonedProject, `${container.label} start`);
    }

    if (container.target.end) {
      container.target.end = resolveBeatLikeTime(container.target.end, clonedProject, `${container.label} end`);
    }
  }

  for (const container of containers) {
    if (container.target.start) {
      container.target.start = resolveMarkerTime(container.target.start, clonedProject, `${container.label} start`);
    }

    if (container.target.end) {
      container.target.end = resolveMarkerTime(container.target.end, clonedProject, `${container.label} end`);
    }
  }

  for (const container of containers) {
    if (container.target.start) {
      container.target.start = resolveRelativeTime(
        container.target.start,
        clonedProject,
        `${container.label} start`,
      );
    }

    if (container.target.end) {
      container.target.end = resolveRelativeTime(container.target.end, clonedProject, `${container.label} end`);
    }
  }

  for (const container of containers) {
    if (container.target.start) {
      container.target.start = resolvePreviousTime(
        container.target.start,
        container.previousTarget,
        `${container.label} start`,
      );
    }

    if (container.target.end) {
      container.target.end = resolvePreviousTime(
        container.target.end,
        container.previousTarget,
        `${container.label} end`,
      );
    }
  }

  for (const container of containers) {
    inferEndFromDuration(container);
  }

  for (const container of containers) {
    if (
      (container.target.start && container.target.start.type !== "absolute") ||
      (container.target.end && container.target.end.type !== "absolute") ||
      (!container.target.end && container.target.durationSec !== undefined)
    ) {
      throw createCompilerError(
        "TIMING_CYCLE",
        `${container.label} still has unresolved timing after resolution.`,
      );
    }
  }

  for (const marker of clonedProject.markers) {
    if (marker.time.type !== "absolute") {
      throw createCompilerError(
        "TIMING_CYCLE",
        `marker "${marker.id}" still has unresolved timing after resolution.`,
      );
    }
  }

  assertResolvedDurations(containers);

  return RenderProjectV1Schema.parse(stripInputOnlyLayerFields(clonedProject));
};

export const resolveTimeline = resolveTiming;
