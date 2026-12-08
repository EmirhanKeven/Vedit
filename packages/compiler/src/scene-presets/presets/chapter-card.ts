import type { ChapterCardScriptSceneV1, InputLayerV1, InputSceneV1 } from "@vedit/contracts";

import { fitChoreographyStages } from "../../choreography/index.js";
import { resolveMotionPreset } from "../../motion/index.js";
import { createBackdropLayers } from "../../scene-primitives/index.js";
import { textLayer, type CompileScenePresetInput } from "../types.js";

export const compileChapterCard = ({
  scene,
  placement,
  theme,
  target,
  choreography,
}: CompileScenePresetInput<ChapterCardScriptSceneV1>): InputSceneV1 => {
  const durationSec = placement.endSec - placement.startSec;
  const rawNumberStartSec = choreography.numberDelaySec;
  const rawNumberEndSec = rawNumberStartSec + choreography.numberEnterSec;
  const rawTitleStartSec = rawNumberEndSec + choreography.titleDelaySec;
  const rawTitleEndSec = rawTitleStartSec + choreography.titleEnterSec;
  const rawSubtitleStartSec =
    rawTitleEndSec + choreography.subtitleDelaySec;
  const rawSubtitleEndSec =
    rawSubtitleStartSec + choreography.itemEnterSec;
  const {
    numberStartSec,
    numberEndSec,
    titleStartSec,
    titleEndSec,
    subtitleStartSec,
    subtitleEndSec,
  } = fitChoreographyStages({
    sceneId: scene.id,
    sceneDurationSec: durationSec,
    choreography,
    stages: {
      numberStartSec: rawNumberStartSec,
      numberEndSec: rawNumberEndSec,
      titleStartSec: rawTitleStartSec,
      titleEndSec: rawTitleEndSec,
      subtitleStartSec: scene.subtitle ? rawSubtitleStartSec : 0,
      subtitleEndSec: scene.subtitle ? rawSubtitleEndSec : 0,
    },
  });
  const layers: InputLayerV1[] = [
    ...createBackdropLayers({
      id: "chapter",
      startSec: 0,
      endSec: durationSec,
      theme,
      target,
      background: theme.treatments.chapter.background,
      overlay: `linear-gradient(180deg, transparent 18%, ${theme.colors.overlay} 100%)`,
      vignette: true,
    }),
    textLayer({
      id: "chapter",
      name: "Chapter Number",
      content: scene.chapter,
      startSec: numberStartSec,
      endSec: durationSec,
      zIndex: 8,
      position: {
        token: "stage.center",
        offsetY: target.format === "vertical" ? -270 : -205,
      },
      theme,
      target,
      typographyRole: theme.roles.label,
      color: theme.colors.accent,
      effects: resolveMotionPreset({
        id: "chapter-number",
        preset: "fade_in",
        startSec: numberStartSec,
        endSec: numberEndSec,
        theme,
      }).effects,
    }),
    textLayer({
      id: "rule",
      name: "Chapter Rule",
      content: " ",
      startSec: titleStartSec,
      endSec: durationSec,
      zIndex: 8,
      position: {
        token: "stage.center",
        offsetY: target.format === "vertical" ? -120 : -105,
      },
      theme,
      target,
      typographyRole: "label",
      width: target.format === "vertical" ? "16%" : "10%",
      height: "3px",
      padding: "0",
      background: theme.treatments.chapter.ruleColor,
      effects: resolveMotionPreset({
        id: "chapter-rule",
        preset: "scale_fade_in",
        startSec: titleStartSec,
        endSec: titleEndSec,
        theme,
      }).effects,
    }),
    textLayer({
      id: "title",
      name: "Chapter Title",
      content: scene.title,
      startSec: titleStartSec,
      endSec: durationSec,
      zIndex: 9,
      position: {
        token: "stage.center",
        offsetY: scene.subtitle ? -5 : 28,
      },
      theme,
      target,
      typographyRole: "title",
      maxWidth: target.format === "vertical" ? "84%" : "72%",
      effects: resolveMotionPreset({
        id: "chapter-title",
        preset: choreography.enterMotion ?? "chapter_reveal",
        startSec: titleStartSec,
        endSec: titleEndSec,
        theme,
      }).effects,
    }),
  ];

  if (scene.subtitle) {
    layers.push(
      textLayer({
        id: "subtitle",
        name: "Chapter Subtitle",
        content: scene.subtitle,
        startSec: subtitleStartSec,
        endSec: durationSec,
        zIndex: 10,
        position: {
          token: "stage.center",
          offsetY: target.format === "vertical" ? 185 : 145,
        },
        theme,
        target,
        typographyRole: "subtitle",
        color: theme.colors.textSecondary,
        effects: resolveMotionPreset({
          id: "chapter-subtitle",
          preset: "fade_in",
          startSec: subtitleStartSec,
          endSec: subtitleEndSec,
          theme,
        }).effects,
      }),
    );
  }

  return {
    id: scene.id,
    title: scene.title,
    kind: "intro",
    start: { type: "absolute", sec: placement.startSec },
    durationSec,
    layers,
  };
};
