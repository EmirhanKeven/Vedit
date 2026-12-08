import type {
  CinematicImagePanScriptSceneV1,
  InputEffectV1,
  InputLayerV1,
  InputSceneV1,
} from "@vedit/contracts";

import { fitChoreographyStages } from "../../choreography/index.js";
import { resolveMotionPreset } from "../../motion/index.js";
import { createBackdropLayers } from "../../scene-primitives/index.js";
import {
  imageLayer,
  pan,
  textLayer,
  zoom,
  type CompileScenePresetInput,
} from "../types.js";

const stableDirection = (value: string): -1 | 1 => {
  let hash = 0;
  for (const character of value) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return (hash >>> 0) % 2 === 0 ? -1 : 1;
};

const focalPointToCss = (
  focalPoint: CinematicImagePanScriptSceneV1["focalPoint"],
): string => {
  switch (focalPoint) {
    case "top":
      return "50% 25%";
    case "bottom":
      return "50% 75%";
    case "left":
      return "30% 50%";
    case "right":
      return "70% 50%";
    case "center":
    default:
      return "50% 50%";
  }
};

export const compileCinematicImagePan = ({
  scene,
  placement,
  theme,
  target,
  choreography,
}: CompileScenePresetInput<CinematicImagePanScriptSceneV1>): InputSceneV1 => {
  const durationSec = placement.endSec - placement.startSec;
  const direction = stableDirection(scene.id);
  const motionMode = scene.motionMode ?? "single_pass";
  const title = scene.title ?? scene.keyword;
  const rawMovementStartSec =
    choreography.initialHoldSec + choreography.movementDelaySec;
  const latestMovementEndSec = Math.max(
    rawMovementStartSec + 0.1,
    durationSec - choreography.finalHoldSec - choreography.outroSec,
  );
  const rawMovementEndSec =
    choreography.movementDurationSec > 0
      ? Math.min(
          latestMovementEndSec,
          rawMovementStartSec + choreography.movementDurationSec,
        )
      : latestMovementEndSec;
  const rawTitleStartSec =
    choreography.initialHoldSec + choreography.titleDelaySec;
  const rawTitleEndSec = rawTitleStartSec + choreography.titleEnterSec;
  const rawSubtitleStartSec =
    rawTitleEndSec + choreography.subtitleDelaySec;
  const rawSubtitleEndSec =
    rawSubtitleStartSec + choreography.itemEnterSec;
  const stages = fitChoreographyStages({
    sceneId: scene.id,
    sceneDurationSec: durationSec,
    choreography,
    stages: {
      movementStartSec: rawMovementStartSec,
      movementEndSec: rawMovementEndSec,
      titleStartSec: rawTitleStartSec,
      titleEndSec: title ? rawTitleEndSec : 0,
      subtitleStartSec: scene.subtitle ? rawSubtitleStartSec : 0,
      subtitleEndSec: scene.subtitle ? rawSubtitleEndSec : 0,
    },
  });
  const {
    movementStartSec,
    movementEndSec,
    titleStartSec,
    titleEndSec,
    subtitleStartSec,
    subtitleEndSec,
  } = stages;

  const movementIntensity = choreography.effectIntensity;
  const movementDurationSec = movementEndSec - movementStartSec;
  const movementMiddleSec =
    movementStartSec + movementDurationSec * 0.58;
  const pushIn = scene.motion !== "pull_out";
  const startScale =
    1 + (pushIn ? 0.025 : 0.12) * movementIntensity;
  const endScale =
    1 + (pushIn ? 0.12 : 0.025) * movementIntensity;
  const middleScale = startScale + (endScale - startScale) * 0.58;
  const startX = direction * -1.6 * movementIntensity;
  const endX = direction * 1.6 * movementIntensity;
  const middleX = startX + (endX - startX) * 0.58;
  const startY = -0.5 * movementIntensity;
  const endY = 0.5 * movementIntensity;
  const middleY = startY + (endY - startY) * 0.58;
  const imageEffects: InputEffectV1[] = [];

  if (motionMode === "looped") {
    imageEffects.push(
      zoom(
        "cinematic-loop-out",
        movementStartSec,
        movementMiddleSec,
        startScale,
        endScale,
      ),
      pan(
        movementStartSec,
        movementMiddleSec,
        startX,
        endX,
        startY,
        endY,
      ),
      zoom(
        "cinematic-loop-back",
        movementMiddleSec,
        movementEndSec,
        endScale,
        startScale,
      ),
      pan(
        movementMiddleSec,
        movementEndSec,
        endX,
        startX,
        endY,
        startY,
      ),
      zoom(
        "cinematic-loop-hold",
        movementEndSec,
        durationSec,
        startScale,
        startScale,
      ),
      pan(
        movementEndSec,
        durationSec,
        startX,
        startX,
        startY,
        startY,
      ),
    );
  } else if (motionMode === "two_stage") {
    imageEffects.push(
      zoom(
        "cinematic-stage-one",
        movementStartSec,
        movementMiddleSec,
        startScale,
        middleScale,
      ),
      pan(
        movementStartSec,
        movementMiddleSec,
        startX,
        middleX,
        startY,
        middleY,
      ),
      zoom(
        "cinematic-stage-two",
        movementMiddleSec,
        movementEndSec,
        middleScale,
        endScale,
      ),
      pan(
        movementMiddleSec,
        movementEndSec,
        middleX,
        endX,
        middleY,
        endY,
      ),
      zoom(
        "cinematic-final-scale",
        movementEndSec,
        durationSec,
        endScale,
        endScale,
      ),
      pan(
        movementEndSec,
        durationSec,
        endX,
        endX,
        endY,
        endY,
      ),
    );
  } else {
    imageEffects.push(
      zoom(
        "cinematic-single-pass-scale",
        movementStartSec,
        movementEndSec,
        startScale,
        endScale,
      ),
      pan(
        movementStartSec,
        movementEndSec,
        startX,
        endX,
        startY,
        endY,
      ),
      zoom(
        "cinematic-final-scale",
        movementEndSec,
        durationSec,
        endScale,
        endScale,
      ),
      pan(
        movementEndSec,
        durationSec,
        endX,
        endX,
        endY,
        endY,
      ),
    );
  }
  const layers: InputLayerV1[] = [
    ...createBackdropLayers({
      id: "cinematic",
      startSec: 0,
      endSec: durationSec,
      theme,
      target,
    }),
    imageLayer({
      id: "image",
      name: "Cinematic Image",
      assetId: scene.assetId,
      startSec: 0,
      endSec: durationSec,
      zIndex: 0,
      theme,
      target,
      fit: "cover",
      objectFit: "cover",
      objectPosition: focalPointToCss(scene.focalPoint),
      effects: imageEffects,
    }),
    ...createBackdropLayers({
      id: "cinematic-grade",
      startSec: 0,
      endSec: durationSec,
      theme,
      target,
      background: "transparent",
      overlay: `linear-gradient(180deg, transparent 30%, ${theme.colors.overlay} 100%)`,
      vignette: true,
      zIndex: 1,
    }),
  ];

  if (title) {
    layers.push(
      textLayer({
        id: "title",
        name: "Cinematic Title",
        content: title,
        startSec: titleStartSec,
        endSec: durationSec,
        zIndex: 10,
        position: { token: scene.subtitle ? "lower.third" : "safe.caption", offsetY: scene.subtitle ? 80 : 0 },
        theme,
        target,
        typographyRole: theme.roles.title,
        effects: resolveMotionPreset({
          id: "cinematic-title",
          preset: choreography.enterMotion ?? "slide_up",
          startSec: titleStartSec,
          endSec: titleEndSec,
          theme,
        }).effects,
      }),
    );
  }

  if (scene.subtitle) {
    layers.push(
      textLayer({
        id: "subtitle",
        name: "Cinematic Subtitle",
        content: scene.subtitle,
        startSec: subtitleStartSec,
        endSec: durationSec,
        zIndex: 11,
        position: { token: "safe.caption", offsetY: 40 },
        theme,
        target,
        typographyRole: "subtitle",
        color: theme.colors.textSecondary,
        effects: resolveMotionPreset({
          id: "cinematic-subtitle",
          preset: choreography.enterMotion ?? "fade_in",
          startSec: subtitleStartSec,
          endSec: subtitleEndSec,
          theme,
        }).effects,
      }),
    );
  }

  return {
    id: scene.id,
    title: title ?? scene.voiceover,
    kind: "body",
    start: { type: "absolute", sec: placement.startSec },
    durationSec,
    layers,
  };
};
