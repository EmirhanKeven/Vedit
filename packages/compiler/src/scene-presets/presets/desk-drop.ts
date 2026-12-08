import type { DeskDropScriptSceneV1, InputLayerV1, InputSceneV1 } from "@vedit/contracts";

import { resolveMotionPreset } from "../../motion/index.js";
import {
  assertChoreographyEndFits,
  createRevealSchedule,
} from "../../choreography/index.js";
import {
  createBackdropLayers,
  createCardPrimitive,
  createGridLayout,
  createImageCardPrimitive,
} from "../../scene-primitives/index.js";
import { imageLayer, textLayer, type CompileScenePresetInput } from "../types.js";

const stableUnit = (value: string): number => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
};

const stableRotation = (sceneId: string, itemId: string, rangeDeg: number): number =>
  (stableUnit(`${sceneId}:${itemId}`) * 2 - 1) * rangeDeg;

export const compileDeskDrop = ({
  scene,
  placement,
  theme,
  target,
  choreography,
}: CompileScenePresetInput<DeskDropScriptSceneV1>): InputSceneV1 => {
  const durationSec = placement.endSec - placement.startSec;
  const layers: InputLayerV1[] = [
    ...createBackdropLayers({
      id: "desk",
      startSec: 0,
      endSec: durationSec,
      theme,
      target,
      background: theme.treatments.desk.background,
      vignette: true,
      zIndex: -20,
    }),
  ];
  const revealSchedule = createRevealSchedule({
    itemCount: scene.items.length,
    includeHeader: Boolean(scene.title),
    choreography,
  });
  const grid = createGridLayout({
    itemCount: scene.items.length,
    layoutMode: "desk",
    target,
  });
  const itemStartSecs = scene.items.map((_, index) => {
    const plan = revealSchedule.groups.find((group) =>
      group.itemIndexes.includes(index),
    );
    const priorItemDelaySec =
      choreography.revealMode === "sequential"
        ? scene.items
            .slice(0, index)
            .reduce(
              (total, priorItem) =>
                total + (priorItem.delayAfterSec ?? 0),
              0,
            )
        : 0;
    return (plan?.startSec ?? 0) + priorItemDelaySec;
  });

  if (scene.backgroundAssetId) {
    layers.push(
      imageLayer({
        id: "desk-background",
        name: "Desk Background",
        assetId: scene.backgroundAssetId,
        startSec: 0,
        endSec: durationSec,
        zIndex: -10,
        theme,
        target,
        fit: "cover",
        objectFit: "cover",
        effects: resolveMotionPreset({
          id: "desk-background",
          preset: "cinematic_push_in",
          startSec: choreography.introSec,
          endSec: durationSec,
          theme,
        }).effects,
      }),
      ...createBackdropLayers({
        id: "desk-background-grade",
        startSec: 0,
        endSec: durationSec,
        theme,
        target,
        background: "transparent",
        overlay: theme.colors.overlay,
        zIndex: -9,
      }),
    );
  }

  layers.push(
    ...createCardPrimitive({
      id: "desk-surface",
      name: "Desk Surface",
      startSec: 0,
      endSec: durationSec,
      zIndex: 0,
      position: {
        token: "stage.center",
        offsetY: target.format === "vertical" ? target.height * 0.055 : target.height * 0.06,
      },
      theme,
      target,
      width: target.format === "vertical" ? "88%" : "78%",
      height: target.format === "vertical" ? "70%" : "72%",
      padding: "0",
      background: theme.treatments.desk.surface,
      effects: resolveMotionPreset({
        id: "desk-surface-enter",
        preset: "fade_in",
        startSec: 0,
        endSec: Math.max(0.1, choreography.introSec),
        theme,
      }).effects,
      effectIntensity: choreography.effectIntensity,
    }),
  );

  if (scene.title) {
    const headerStartSec = choreography.introSec + choreography.headerDelaySec;
    layers.push(
      textLayer({
        id: "title",
        name: "Desk Drop Title",
        content: scene.title,
        startSec: headerStartSec,
        endSec: durationSec,
        zIndex: 50,
        position: { token: "safe.title", anchor: "center" },
        theme,
        target,
        typographyRole: "title",
        color: theme.colors.textPrimary,
        effects: resolveMotionPreset({
          id: "desk-title",
          preset: "slide_down",
          startSec: headerStartSec,
          endSec: Math.min(
            durationSec,
            headerStartSec + choreography.headerEnterSec,
          ),
          theme,
        }).effects,
      }),
    );
  }

  scene.items.forEach((item, index) => {
    const plan = revealSchedule.groups.find((group) =>
      group.itemIndexes.includes(index),
    );
    const layout = grid[index];
    if (!plan || !layout) {
      return;
    }

    const startSec = itemStartSecs[index] ?? plan.startSec;
    const nextRevealStartSec = itemStartSecs.find(
      (candidate, candidateIndex) =>
        candidateIndex > index && candidate > startSec + 1e-6,
    );
    const endSec =
      scene.accumulationMode === "replace" && nextRevealStartSec !== undefined
        ? nextRevealStartSec
        : durationSec;
    const rotationDeg = stableRotation(
      scene.id,
      item.assetId,
      theme.cards.defaultRotationRangeDeg,
    );
    const enterMotion = item.enterMotion ?? choreography.enterMotion;

    layers.push(
      ...createImageCardPrimitive({
        id: `item-${index + 1}`,
        name: `${item.label} Card`,
        assetId: item.assetId,
        label: item.label,
        startSec,
        endSec,
        zIndex: 5 + index * 4,
        position: layout.position,
        width: layout.width,
        height: layout.height,
        theme,
        target,
        rotationDeg,
        enterDurationSec: choreography.itemEnterSec,
        settleDurationSec: choreography.settleSec,
        ...(enterMotion ? { enterMotion } : {}),
        effectIntensity: choreography.effectIntensity,
      }),
    );
  });

  const lastItemEndSec = scene.items.reduce((latestEndSec, item, index) => {
    const plan = revealSchedule.groups.find((group) =>
      group.itemIndexes.includes(index),
    );
    if (!plan) {
      return latestEndSec;
    }
    const priorItemDelaySec =
      choreography.revealMode === "sequential"
        ? scene.items
            .slice(0, index)
            .reduce((total, priorItem) => total + (priorItem.delayAfterSec ?? 0), 0)
        : 0;
    return Math.max(
      latestEndSec,
      plan.settleEndSec + priorItemDelaySec + choreography.itemHoldSec,
    );
  }, 0);
  assertChoreographyEndFits({
    sceneId: scene.id,
    sceneDurationSec: durationSec,
    latestContentEndSec: lastItemEndSec,
    choreography,
  });

  if (scene.voiceover) {
    const captionStartSec = Math.min(
      durationSec - choreography.outroSec,
      choreography.introSec + choreography.headerDelaySec,
    );
    layers.push(
      textLayer({
        id: "voiceover-caption",
        name: "Desk Caption",
        content: scene.voiceover,
        startSec: captionStartSec,
        endSec: Math.max(
          captionStartSec + 0.1,
          durationSec - choreography.outroSec,
        ),
        zIndex: 80,
        position: { token: "safe.caption", anchor: "bottomCenter" },
        theme,
        target,
        typographyRole: "caption",
        color: theme.colors.textSecondary,
        backgroundColor: theme.colors.surface,
        border: `${theme.cards.borderWidth}px solid ${theme.colors.border}`,
        borderRadius: `${theme.cards.borderRadius}px`,
        padding: target.format === "vertical" ? "18px 28px" : "14px 28px",
        effects: resolveMotionPreset({
          id: "desk-caption",
          preset: "fade_in",
          startSec: captionStartSec,
          theme,
        }).effects,
      }),
    );
  }

  return {
    id: scene.id,
    title: scene.title ?? scene.voiceover,
    kind: "body",
    start: { type: "absolute", sec: placement.startSec },
    durationSec,
    layers,
  };
};
