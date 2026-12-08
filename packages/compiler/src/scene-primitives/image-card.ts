import type {
  InputLayerV1,
  OutputTargetV1,
  SceneEnterMotionV1,
} from "@vedit/contracts";

import { resolveMotionPreset } from "../motion/index.js";
import {
  imageLayer,
  opacity,
  pan,
  textLayer,
  zoom,
  type AuthorLayoutPosition,
} from "../scene-presets/types.js";
import type { SceneTheme } from "../themes/index.js";
import { createCardPrimitive } from "./card.js";

export const createImageCardPrimitive = (input: {
  id: string;
  name: string;
  assetId: string;
  label?: string;
  caption?: string;
  startSec: number;
  endSec: number;
  zIndex: number;
  position: AuthorLayoutPosition;
  width: string;
  height: string;
  theme: SceneTheme;
  target: OutputTargetV1;
  rotationDeg?: number;
  enterDurationSec?: number;
  settleDurationSec?: number;
  enterMotion?: SceneEnterMotionV1;
  effectIntensity?: number;
}): InputLayerV1[] => {
  const enterEndSec = Math.min(
    input.endSec,
    input.startSec +
      (input.enterDurationSec ?? input.theme.motion.enterDurationSec * 1.2),
  );
  const settleEndSec = Math.min(
    input.endSec,
    enterEndSec +
      (input.settleDurationSec ?? input.theme.motion.enterDurationSec),
  );
  const enterEffects = resolveMotionPreset({
    id: `${input.id}-enter`,
    preset: input.enterMotion ?? "card_drop",
    startSec: input.startSec,
    endSec: enterEndSec,
    theme: input.theme,
  }).effects;
  const stableHoldEffects =
    input.endSec > settleEndSec
      ? [
          pan(settleEndSec, input.endSec, 0, 0, 0, 0),
          zoom(
            `${input.id}-stable-scale`,
            settleEndSec,
            input.endSec,
            1,
            1,
          ),
        ]
      : [];
  const stableRotationDeg =
    input.rotationDeg === undefined
      ? undefined
      : Math.round(input.rotationDeg * 1000) / 1000;
  const layers: InputLayerV1[] = [
    ...createCardPrimitive({
      id: input.id,
      name: input.name,
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: input.zIndex,
      position: input.position,
      theme: input.theme,
      target: input.target,
      width: input.width,
      height: input.height,
      padding: `${input.theme.cards.padding}px`,
      effects: [...enterEffects, ...stableHoldEffects],
      ...(input.effectIntensity !== undefined
        ? { effectIntensity: input.effectIntensity }
        : {}),
    }),
    imageLayer({
      id: `${input.id}-image`,
      name: `${input.name} Image`,
      assetId: input.assetId,
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: input.zIndex + 1,
      position: input.position,
      width: input.width,
      height: input.height,
      fit: "contain",
      objectFit: input.theme.cards.imageFit,
      border: `${input.theme.cards.borderWidth}px solid ${input.theme.colors.border}`,
      borderRadius: `${input.theme.cards.borderRadius}px`,
      boxShadow: `0 ${input.theme.cards.shadowOffsetY}px ${Math.round(input.theme.cards.shadowBlur * (input.effectIntensity ?? 1))}px ${input.theme.colors.shadow}`,
      backgroundColor: input.theme.colors.surfaceAlt,
      theme: input.theme,
      target: input.target,
      effects: [
        ...enterEffects,
        ...(settleEndSec > enterEndSec
          ? resolveMotionPreset({
              id: `${input.id}-settle`,
              preset: "soft_settle",
              startSec: enterEndSec,
              endSec: settleEndSec,
              theme: input.theme,
            }).effects
          : []),
        ...(stableRotationDeg !== undefined && stableRotationDeg !== 0
          ? [
              {
                id: `${input.id}-rotate`,
                type: "pivotRotate" as const,
                start: { type: "absolute" as const, sec: input.startSec },
                end: { type: "absolute" as const, sec: enterEndSec },
                easing: input.theme.motion.easing,
                fromAngle:
                  stableRotationDeg * 1.8 * (input.effectIntensity ?? 1),
                toAngle: stableRotationDeg * (input.effectIntensity ?? 1),
                origin: "center center",
              },
              ...(input.endSec > enterEndSec
                ? [
                    {
                      id: `${input.id}-rotate-hold`,
                      type: "pivotRotate" as const,
                      start: { type: "absolute" as const, sec: enterEndSec },
                      end: { type: "absolute" as const, sec: input.endSec },
                      easing: "linear" as const,
                      fromAngle:
                        stableRotationDeg * (input.effectIntensity ?? 1),
                      toAngle:
                        stableRotationDeg * (input.effectIntensity ?? 1),
                      origin: "center center",
                    },
                  ]
                : []),
            ]
          : []),
        ...stableHoldEffects,
      ],
    }),
  ];

  if (input.label) {
    const labelStartSec = Math.min(
      input.endSec - 0.1,
      input.startSec + input.theme.motion.enterDurationSec * 0.65,
    );
    layers.push(
      textLayer({
        id: `${input.id}-label`,
        name: `${input.name} Label`,
        content: input.label,
        startSec: labelStartSec,
        endSec: input.endSec,
        zIndex: input.zIndex + 2,
        position: {
          ...input.position,
          offsetY:
            (input.position.offsetY ?? 0) +
            (input.target.format === "vertical" ? input.target.height * 0.085 : input.target.height * 0.14),
        },
        theme: input.theme,
        target: input.target,
        typographyRole: input.theme.roles.label,
        color: input.theme.colors.accent,
        width: input.width,
        effects: [
          opacity(
            `${input.id}-label-in`,
            labelStartSec,
            Math.min(input.endSec, labelStartSec + input.theme.motion.enterDurationSec),
            0,
            1,
          ),
        ],
      }),
    );
  }

  return layers;
};
