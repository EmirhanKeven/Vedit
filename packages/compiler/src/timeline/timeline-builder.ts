import { createCompilerError } from "../errors.js";
import type {
  ResolvedScenePlacement,
  ResolvedTransition,
  SceneTimingRequest,
} from "./types.js";

const getOptionalNonNegative = (
  value: number | undefined,
  field: string,
  sceneId: string,
): number => {
  if (value === undefined) {
    return 0;
  }

  if (!Number.isFinite(value) || value < 0) {
    throw createCompilerError(
      "INVALID_TIMELINE",
      `Scene "${sceneId}" ${field} must be finite and >= 0.`,
      `timeline.${sceneId}.${field}`,
    );
  }

  return value;
};

const validateRequest = (request: SceneTimingRequest): void => {
  if (!request.sceneId.trim()) {
    throw createCompilerError("INVALID_TIMELINE", "Timeline sceneId cannot be empty.");
  }

  if (!Number.isFinite(request.durationSec) || request.durationSec <= 0) {
    throw createCompilerError(
      "INVALID_DURATION",
      `Scene "${request.sceneId}" durationSec must be finite and > 0.`,
      `timeline.${request.sceneId}.durationSec`,
    );
  }

  const leadInSec = getOptionalNonNegative(request.leadInSec, "leadInSec", request.sceneId);
  const trailOutSec = getOptionalNonNegative(request.trailOutSec, "trailOutSec", request.sceneId);
  const effectiveContentDurationSec = request.durationSec - leadInSec - trailOutSec;

  if (effectiveContentDurationSec <= 0) {
    throw createCompilerError(
      "INVALID_TIMELINE",
      `Scene "${request.sceneId}" leadInSec + trailOutSec must be less than durationSec.`,
      `timeline.${request.sceneId}`,
    );
  }

  if (request.transitionToNext) {
    const transitionDurationSec = request.transitionToNext.durationSec ?? 0;
    if (!Number.isFinite(transitionDurationSec) || transitionDurationSec < 0) {
      throw createCompilerError(
        "INVALID_TIMELINE",
        `Scene "${request.sceneId}" transition durationSec must be finite and >= 0.`,
        `timeline.${request.sceneId}.transitionToNext.durationSec`,
      );
    }

    if (request.transitionToNext.type !== "cut" && transitionDurationSec <= 0) {
      throw createCompilerError(
        "INVALID_TIMELINE",
        `Scene "${request.sceneId}" ${request.transitionToNext.type} transition requires durationSec > 0.`,
        `timeline.${request.sceneId}.transitionToNext.durationSec`,
      );
    }

    if (transitionDurationSec >= request.durationSec) {
      throw createCompilerError(
        "INVALID_TIMELINE",
        `Scene "${request.sceneId}" transition durationSec must be less than scene durationSec.`,
        `timeline.${request.sceneId}.transitionToNext.durationSec`,
      );
    }
  }
};

export class TimelineBuilder {
  resolve(requests: SceneTimingRequest[]): ResolvedScenePlacement[] {
    requests.forEach(validateRequest);

    const placements: ResolvedScenePlacement[] = [];
    let cursorSec = 0;

    requests.forEach((request, index) => {
      const previousPlacement = placements.at(-1);
      const previousRequest = requests[index - 1];
      const previousTransition = previousRequest?.transitionToNext;
      const previousTransitionDurationSec = previousTransition?.durationSec ?? 0;
      const previousGapAfterSec = previousRequest
        ? getOptionalNonNegative(previousRequest.gapAfterSec, "gapAfterSec", previousRequest.sceneId)
        : 0;
      const gapBeforeSec = getOptionalNonNegative(request.gapBeforeSec, "gapBeforeSec", request.sceneId);
      const leadInSec = getOptionalNonNegative(request.leadInSec, "leadInSec", request.sceneId);
      const trailOutSec = getOptionalNonNegative(request.trailOutSec, "trailOutSec", request.sceneId);

      const overlapSec = previousTransition?.type === "crossfade" ? previousTransitionDurationSec : 0;
      const startSec = Math.max(0, cursorSec + previousGapAfterSec + gapBeforeSec - overlapSec);

      if (previousPlacement && startSec < previousPlacement.contentStartSec) {
        throw createCompilerError(
          "INVALID_TIMELINE",
          `Scene "${request.sceneId}" overlap starts before previous scene content begins.`,
          `timeline.${request.sceneId}`,
        );
      }

      const endSec = startSec + request.durationSec;
      if (
        previousTransition &&
        previousTransition.type !== "cut" &&
        previousTransitionDurationSec >= request.durationSec
      ) {
        throw createCompilerError(
          "INVALID_TIMELINE",
          `Transition into scene "${request.sceneId}" must be shorter than that scene.`,
          `timeline.${request.sceneId}.transitionIn`,
        );
      }
      const transitionOut = this.createTransitionOut(request, requests[index + 1]?.sceneId, startSec, endSec);
      const placement: ResolvedScenePlacement = {
        sceneId: request.sceneId,
        startSec,
        endSec,
        contentStartSec: startSec + leadInSec,
        contentEndSec: endSec - trailOutSec,
        ...(transitionOut ? { transitionOut } : {}),
      };

      const previousResolvedTransition = previousPlacement?.transitionOut;
      if (previousResolvedTransition && previousTransition && previousTransition.type !== "cut") {
        placement.transitionIn =
          previousTransition.type === "crossfade"
            ? {
                ...previousResolvedTransition,
                toSceneId: request.sceneId,
              }
            : {
                type: "fade_through_black",
                durationSec: previousTransitionDurationSec,
                startSec,
                endSec: startSec + previousTransitionDurationSec,
                fromSceneId: previousRequest?.sceneId ?? request.sceneId,
                toSceneId: request.sceneId,
              };
        previousResolvedTransition.toSceneId = request.sceneId;
      }

      placements.push(placement);
      cursorSec = endSec;
    });

    return placements;
  }

  private createTransitionOut(
    request: SceneTimingRequest,
    nextSceneId: string | undefined,
    startSec: number,
    endSec: number,
  ): ResolvedTransition | undefined {
    if (!request.transitionToNext || !nextSceneId) {
      return undefined;
    }

    const durationSec = request.transitionToNext.durationSec ?? 0;
    if (request.transitionToNext.type === "cut") {
      return {
        type: "cut",
        durationSec: 0,
        startSec: endSec,
        endSec,
        fromSceneId: request.sceneId,
        toSceneId: nextSceneId,
      };
    }

    return {
      type: "crossfade",
      durationSec,
      startSec: endSec - durationSec,
      endSec,
      fromSceneId: request.sceneId,
      toSceneId: nextSceneId,
    };
  }
}

export const buildTimeline = (requests: SceneTimingRequest[]): ResolvedScenePlacement[] => {
  return new TimelineBuilder().resolve(requests);
};
