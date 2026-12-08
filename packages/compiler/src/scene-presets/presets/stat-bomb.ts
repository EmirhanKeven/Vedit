import type { InputLayerV1, InputSceneV1, StatBombScriptSceneV1 } from "@vedit/contracts";

import { fitChoreographyStages } from "../../choreography/index.js";
import { resolveMotionPreset } from "../../motion/index.js";
import { createBackdropLayers } from "../../scene-primitives/index.js";
import {
  opacity,
  textLayer,
  zoom,
  type CompileScenePresetInput,
} from "../types.js";

export const compileStatBomb = ({
  scene,
  placement,
  theme,
  target,
  choreography,
}: CompileScenePresetInput<StatBombScriptSceneV1>): InputSceneV1 => {
  const durationSec = placement.endSec - placement.startSec;
  const revealStyle = scene.statRevealStyle ?? "clean";
  const labelDelaySec =
    scene.choreography?.labelDelaySec ??
    (revealStyle === "impact"
      ? choreography.labelDelaySec
      : revealStyle === "soft"
        ? 0.65 * choreography.motionScale
        : 0.45 * choreography.motionScale);
  const supportDelaySec =
    scene.choreography?.supportDelaySec ??
    (revealStyle === "impact"
      ? choreography.supportDelaySec
      : revealStyle === "soft"
        ? 0.8 * choreography.motionScale
        : 0.6 * choreography.motionScale);
  const rawStatStartSec = choreography.statDelaySec;
  const rawStatEndSec = rawStatStartSec + choreography.itemEnterSec;
  const rawLabelStartSec = rawStatEndSec + labelDelaySec;
  const rawLabelEndSec = rawLabelStartSec + choreography.headerEnterSec;
  const rawSupportingStartSec =
    (scene.label ? rawLabelEndSec : rawStatEndSec) +
    supportDelaySec;
  const rawSupportingEndSec =
    rawSupportingStartSec + choreography.itemEnterSec;
  const {
    statStartSec,
    statEndSec,
    labelStartSec,
    labelEndSec,
    supportingStartSec,
    supportingEndSec,
  } = fitChoreographyStages({
    sceneId: scene.id,
    sceneDurationSec: durationSec,
    choreography,
    stages: {
      statStartSec: rawStatStartSec,
      statEndSec: rawStatEndSec,
      labelStartSec: scene.label ? rawLabelStartSec : 0,
      labelEndSec: scene.label ? rawLabelEndSec : 0,
      supportingStartSec: scene.supportingText
        ? rawSupportingStartSec
        : 0,
      supportingEndSec: scene.supportingText ? rawSupportingEndSec : 0,
    },
  });
  const layers: InputLayerV1[] = [
    ...createBackdropLayers({
      id: "stat",
      startSec: 0,
      endSec: durationSec,
      theme,
      target,
      background: theme.treatments.stat.background,
      vignette: true,
    }),
    textLayer({
      id: "stat",
      name: "Primary Statistic",
      content: scene.stat,
      startSec: statStartSec,
      endSec: durationSec,
      zIndex: 8,
      position: {
        token: "stage.center",
        offsetY: scene.label || scene.supportingText ? (target.format === "vertical" ? -120 : -72) : 0,
      },
      theme,
      target,
      typographyRole: "stat",
      color: theme.colors.accent,
      textShadow: theme.treatments.stat.glow,
      effects:
        revealStyle === "impact"
          ? resolveMotionPreset({
              id: "stat-reveal",
              preset: choreography.enterMotion ?? "stat_reveal",
              startSec: statStartSec,
              endSec: statEndSec,
              theme,
            }).effects
          : revealStyle === "soft"
            ? [
                opacity(
                  "stat-soft-in",
                  statStartSec,
                  statEndSec,
                  0,
                  1,
                ),
              ]
            : [
                opacity(
                  "stat-clean-in",
                  statStartSec,
                  statEndSec,
                  0,
                  1,
                ),
                zoom(
                  "stat-clean-scale",
                  statStartSec,
                  statEndSec,
                  1 - 0.035 * choreography.effectIntensity,
                  1,
                ),
              ],
    }),
  ];

  if (scene.label) {
    layers.push(
      textLayer({
        id: "label",
        name: "Statistic Label",
        content: scene.label,
        startSec: labelStartSec,
        endSec: durationSec,
        zIndex: 9,
        position: { token: "stage.center", offsetY: target.format === "vertical" ? 86 : 72 },
        theme,
        target,
        typographyRole: "subtitle",
        effects: resolveMotionPreset({
          id: "stat-label",
          preset: revealStyle === "impact" ? "slide_up" : "fade_in",
          startSec: labelStartSec,
          endSec: labelEndSec,
          theme,
        }).effects,
      }),
    );
  }

  if (scene.supportingText) {
    layers.push(
      textLayer({
        id: "supporting",
        name: "Statistic Supporting Text",
        content: scene.supportingText,
        startSec: supportingStartSec,
        endSec: durationSec,
        zIndex: 10,
        position: { token: "safe.caption" },
        theme,
        target,
        typographyRole: "body",
        textAlign: "center",
        color: theme.colors.textSecondary,
        effects: resolveMotionPreset({
          id: "stat-supporting",
          preset: "fade_in",
          startSec: supportingStartSec,
          endSec: supportingEndSec,
          theme,
        }).effects,
      }),
    );
  }

  return {
    id: scene.id,
    title: scene.voiceover,
    kind: "body",
    start: { type: "absolute", sec: placement.startSec },
    durationSec,
    layers,
  };
};
