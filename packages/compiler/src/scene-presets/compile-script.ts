import {
  ExplainedVideoV1Schema,
  InputProjectV1Schema,
  getOutputTargetPresetV1,
  type ExplainedSequenceScriptSceneV1,
  type InputLayerV1,
  type InputProjectV1,
  type InputSceneV1,
  type OutputTargetV1,
  type ScenePresetScriptSceneV1,
  type ScriptSceneV1,
} from "@vedit/contracts";

import { collectSceneAnalysisRequirements } from "../analysis/index.js";
import {
  resolveSceneChoreography,
  type ResolvedSceneChoreography,
} from "../choreography/index.js";
import { createCompilerError } from "../errors.js";
import {
  compileExplainedSequenceScenes,
  getExplainedSequenceDurationSec,
} from "../explained/index.js";
import { buildTimeline, type ResolvedScenePlacement, type SceneTimingRequest } from "../timeline/index.js";
import { resolveSceneTheme } from "../themes/index.js";
import { applySceneTransitions } from "../transitions/index.js";
import { resolveMotionPreset } from "../motion/index.js";
import { applyScriptDefaults } from "./apply-defaults.js";
import { compileScenePreset } from "./registry.js";
import { imageLayer, opacity, textLayer } from "./types.js";
import { validateScriptSections } from "./validate-script.js";

const getAbsoluteSec = (time: { type: string; sec?: number } | undefined): number | undefined => {
  return time?.type === "absolute" && typeof time.sec === "number" ? time.sec : undefined;
};

const resolveCompileTarget = (project: InputProjectV1): OutputTargetV1 => {
  if (project.target) {
    return project.target;
  }
  if (project.selectedTargetId) {
    return (
      project.targets.find((target) => target.id === project.selectedTargetId) ??
      getOutputTargetPresetV1(project.selectedTargetId)
    );
  }
  if (project.targets.length === 1 && project.targets[0]) {
    return project.targets[0];
  }

  const { width, height } = project.resolution;
  const horizontalMargin = Math.round(width * 0.1);
  const verticalMargin = Math.round(height * 0.1);
  return {
    id: "compiler_resolution_fallback",
    width,
    height,
    fps: project.fps,
    format: width === height ? "square" : width > height ? "horizontal" : "vertical",
    aspectRatio: `${width}:${height}`,
    safeZones: {
      action: {
        x: Math.round(width * 0.05),
        y: Math.round(height * 0.05),
        width: Math.round(width * 0.9),
        height: Math.round(height * 0.9),
      },
      title: {
        x: horizontalMargin,
        y: verticalMargin,
        width: width - horizontalMargin * 2,
        height: Math.round(height * 0.2),
      },
      caption: {
        x: horizontalMargin,
        y: height - verticalMargin - Math.round(height * 0.2),
        width: width - horizontalMargin * 2,
        height: Math.round(height * 0.2),
      },
    },
  };
};

const getLayerEndSec = (layer: InputLayerV1): number => {
  return getAbsoluteSec(layer.end) ?? 0;
};

const estimateSceneEndSec = (scene: InputSceneV1, fallbackStartSec: number): number => {
  const startSec = getAbsoluteSec(scene.start) ?? fallbackStartSec;

  if (scene.durationSec !== undefined) {
    return startSec + scene.durationSec;
  }

  const endSec = getAbsoluteSec(scene.end);
  if (endSec !== undefined) {
    return endSec;
  }

  const maxLayerEndSec = scene.layers.reduce((maxEndSec, layer) => Math.max(maxEndSec, getLayerEndSec(layer)), 0);
  return startSec + maxLayerEndSec;
};

const getInitialScriptStartSec = (project: InputProjectV1): number => {
  const layerEndSec = project.layers.reduce((maxEndSec, layer) => Math.max(maxEndSec, getLayerEndSec(layer)), 0);
  let sceneCursorSec = 0;

  for (const scene of project.scenes) {
    sceneCursorSec = Math.max(sceneCursorSec, estimateSceneEndSec(scene, sceneCursorSec));
  }

  return Math.max(layerEndSec, sceneCursorSec);
};

const getScriptSceneDurationSec = (scene: ScriptSceneV1): number => {
  if (typeof scene.duration === "number") {
    return scene.duration;
  }

  throw createCompilerError(
    "UNSUPPORTED_DURATION_MODE",
    `Scene "${scene.id}" uses duration "${scene.duration}". Phase 5A.1 requires numeric durationSec; voiceover-derived duration belongs after analysis.`,
    `script.${scene.id}.duration`,
  );
};

const createOverrideLayer = (
  scriptScene: ScenePresetScriptSceneV1,
  index: number,
  durationSec: number,
  target: OutputTargetV1,
) => {
  const override = scriptScene.overrides[index];
  if (!override || !scriptScene.voiceover) {
    return undefined;
  }

  const phraseIndex = scriptScene.voiceover.toLowerCase().indexOf(override.phrase.toLowerCase());
  if (phraseIndex < 0) {
    return undefined;
  }

  const phrasePosition = phraseIndex / Math.max(1, scriptScene.voiceover.length);
  const startSec = Math.min(durationSec - 0.75, Math.max(0, phrasePosition * durationSec));
  const endSec = Math.min(durationSec, startSec + (override.scene.duration ?? 1.35));
  const theme = resolveSceneTheme(scriptScene.style);

  return textLayer({
    id: `override-${index + 1}`,
    name: `Override ${index + 1}`,
    content: override.phrase.toUpperCase(),
    startSec,
    endSec,
    zIndex: 80 + index,
    position: { token: "stage.center" },
    theme,
    target,
    typographyRole: "display",
    color: theme.colors.accent,
    effects: [opacity(`override-${index + 1}-in`, startSec, startSec + 0.2, 0, 1)],
  });
};

const applyMixinsAndOverrides = (
  compiledScene: InputSceneV1,
  scriptScene: ScenePresetScriptSceneV1,
  placement: ResolvedScenePlacement,
  target: OutputTargetV1,
): InputSceneV1 => {
  const theme = resolveSceneTheme(scriptScene.style);
  const durationSec = placement.endSec - placement.startSec;
  const extraLayers: InputLayerV1[] = [];

  scriptScene.mixins.forEach((mixin, index) => {
    switch (mixin.type) {
      case "source_badge":
        extraLayers.push(
          textLayer({
            id: `mixin-source-badge-${index + 1}`,
            name: "Source Badge",
            content: mixin.label,
            startSec: 0,
            endSec: durationSec,
            zIndex: 90 + index,
            position: { token: "safe.caption", anchor: "bottomRight", offsetX: -24, offsetY: -24 },
            theme,
            target,
            typographyRole: "label",
            color: theme.colors.accent,
          }),
        );
        break;
      case "watermark":
        extraLayers.push(
          textLayer({
            id: `mixin-watermark-${index + 1}`,
            name: "Watermark",
            content: mixin.text,
            startSec: 0,
            endSec: durationSec,
            zIndex: 95 + index,
            position: { token: "safe.action", anchor: "topRight", offsetX: -32, offsetY: 32 },
            theme,
            target,
            typographyRole: "label",
          }),
        );
        break;
      case "progress":
        extraLayers.push(
          textLayer({
            id: `mixin-progress-${index + 1}`,
            name: "Progress",
            content: mixin.label ?? "IN PROGRESS",
            startSec: 0,
            endSec: durationSec,
            zIndex: 92 + index,
            position: { token: "safe.title", anchor: "topLeft", offsetX: 32, offsetY: 32 },
            theme,
            target,
            typographyRole: "label",
            color: theme.colors.accent,
          }),
        );
        break;
      case "avatar":
        extraLayers.push(
          imageLayer({
            id: `mixin-avatar-${index + 1}`,
            name: "Avatar",
            assetId: mixin.assetId,
            startSec: 0,
            endSec: durationSec,
            zIndex: 70 + index,
            theme,
            target,
            position: {
              token: "safe.action",
              anchor:
                mixin.position === "left"
                  ? "bottomLeft"
                  : mixin.position === "center"
                    ? "bottomCenter"
                    : "bottomRight",
              offsetX: mixin.position === "left" ? 96 : mixin.position === "right" ? -96 : 0,
              offsetY: -96,
            },
            width: "14%",
            height: "22%",
            fit: "contain",
            objectFit: "scale-down",
            effects: [opacity(`mixin-avatar-${index + 1}-in`, 0, 0.3, 0, 1)],
          }),
        );
        break;
      default: {
        const exhaustiveCheck: never = mixin;
        throw new Error(`Unsupported scene mixin: ${String(exhaustiveCheck)}`);
      }
    }
  });

  scriptScene.overrides.forEach((_, index) => {
    const overrideLayer = createOverrideLayer(scriptScene, index, durationSec, target);
    if (overrideLayer) {
      extraLayers.push(overrideLayer);
    }
  });

  return {
    ...compiledScene,
    layers: [...compiledScene.layers, ...extraLayers],
  };
};

const applyChoreographyOutro = (
  compiledScene: InputSceneV1,
  durationSec: number,
  theme: ReturnType<typeof resolveSceneTheme>,
  choreography: ResolvedSceneChoreography,
): InputSceneV1 => {
  if (choreography.outroSec <= 0) {
    return compiledScene;
  }

  const startSec = Math.max(0, durationSec - choreography.outroSec);
  return {
    ...compiledScene,
    layers: compiledScene.layers.map((layer) =>
      layer.type === "audio"
        ? layer
        : {
            ...layer,
            effects: [
              ...layer.effects,
              ...resolveMotionPreset({
                id: `${layer.id}-choreography-outro`,
                preset: "fade_out",
                startSec,
                endSec: durationSec,
                theme,
              }).effects,
            ],
          },
    ),
  };
};

const compileScriptScene = (
  scene: ScenePresetScriptSceneV1,
  placement: ResolvedScenePlacement,
  target: OutputTargetV1,
): InputSceneV1 => {
  const theme = resolveSceneTheme(scene.style);
  const usesLegacyChoreographyDefaults =
    scene.pacing === undefined &&
    scene.revealMode === undefined &&
    scene.durationFit === undefined &&
    scene.choreography === undefined;
  const itemCount =
    scene.type === "desk_drop"
      ? scene.items.length
      : scene.type === "bullet_stack"
        ? scene.bullets.length
        : scene.type === "broll_cycle"
          ? scene.assetIds.length
          : scene.type === "chapter_card"
            ? scene.subtitle
              ? 3
              : 2
            : scene.type === "quote_card"
              ? scene.source
                ? 3
                : scene.attribution
                  ? 2
                  : 1
              : scene.type === "stat_bomb"
                ? scene.supportingText
                  ? 3
                  : scene.label
                    ? 2
                    : 1
                : 1;
  const choreography = resolveSceneChoreography({
    sceneId: scene.id,
    sceneType: scene.type,
    sceneDurationSec: placement.endSec - placement.startSec,
    itemCount,
    includeHeader:
      scene.type === "desk_drop"
        ? Boolean(scene.title)
        : scene.type === "broll_cycle"
          ? Boolean(scene.title)
          : false,
    ...(scene.pacing ? { pacing: scene.pacing } : {}),
    ...(scene.revealMode
      ? { revealMode: scene.revealMode }
      : usesLegacyChoreographyDefaults
        ? { revealMode: "grouped" as const }
        : {}),
    ...(scene.durationFit ? { durationFit: scene.durationFit } : {}),
    ...(scene.choreography ? { choreography: scene.choreography } : {}),
    theme: theme.choreography,
  });
  const compiledScene = compileScenePreset({
    scene,
    placement,
    theme,
    target,
    choreography,
  });

  const withMixins = applyMixinsAndOverrides(
    compiledScene,
    scene,
    placement,
    target,
  );
  const withOutro = applyChoreographyOutro(
    withMixins,
    placement.endSec - placement.startSec,
    theme,
    choreography,
  );
  return applySceneTransitions(withOutro, placement);
};

const resolveExplainedSequence = (
  scene: ExplainedSequenceScriptSceneV1,
) => {
  const itemsById = new Map(
    scene.sequence.items.map((item) => [item.id, item] as const),
  );
  const focusOrder = scene.focusOrder ?? scene.sequence.items.map((item) => item.id);
  const seen = new Set<string>();

  focusOrder.forEach((itemId, index) => {
    if (seen.has(itemId)) {
      throw createCompilerError(
        "INVALID_COMPILE_INPUT",
        `Explained sequence "${scene.id}" focusOrder contains duplicate item reference "${itemId}".`,
        `script.${scene.id}.focusOrder[${index}]`,
        { sectionId: scene.id, itemId, focusOrderIndex: index },
      );
    }
    if (!itemsById.has(itemId)) {
      throw createCompilerError(
        "INVALID_COMPILE_INPUT",
        `Explained sequence "${scene.id}" focusOrder references missing item "${itemId}".`,
        `script.${scene.id}.focusOrder[${index}]`,
        { sectionId: scene.id, itemId, focusOrderIndex: index },
      );
    }
    seen.add(itemId);
  });

  const omittedItemIds = scene.sequence.items
    .map((item) => item.id)
    .filter((itemId) => !seen.has(itemId));
  if (omittedItemIds.length > 0) {
    throw createCompilerError(
      "INVALID_COMPILE_INPUT",
      `Explained sequence "${scene.id}" focusOrder must include every item exactly once; missing ${omittedItemIds.join(", ")}.`,
      `script.${scene.id}.focusOrder`,
      { sectionId: scene.id, omittedItemIds },
    );
  }

  return ExplainedVideoV1Schema.parse({
    type: "explained_video",
    theme: scene.style ?? "default",
    ...scene.sequence,
    items: focusOrder.map((itemId) => itemsById.get(itemId)!),
  });
};

const compileExplainedScriptScene = (
  project: InputProjectV1,
  scene: ExplainedSequenceScriptSceneV1,
  placement: ResolvedScenePlacement,
): InputSceneV1[] => {
  const explained = resolveExplainedSequence(scene);
  const declaredDurationSec = getScriptSceneDurationSec(scene);
  const requiredDurationSec = getExplainedSequenceDurationSec(explained);

  if (Math.abs(declaredDurationSec - requiredDurationSec) > 1e-6) {
    throw createCompilerError(
      "INVALID_DURATION",
      `Explained sequence "${scene.id}" duration must equal its complete macro plan (${requiredDurationSec}s), received ${declaredDurationSec}s.`,
      `script.${scene.id}.duration`,
      { sectionId: scene.id, declaredDurationSec, requiredDurationSec },
    );
  }

  return compileExplainedSequenceScenes({
    project,
    explained,
    startSec: placement.startSec,
    idPrefix: `${scene.id}-ex`,
  });
};

const createTimelineRequests = (
  project: InputProjectV1,
): SceneTimingRequest[] => {
  const initialScriptStartSec = getInitialScriptStartSec(project);

  return project.script.map((scene, index) => {
    const gapBeforeSec = (scene.gapBeforeSec ?? 0) + (index === 0 ? initialScriptStartSec : 0);
    const sceneTransition =
      "transitionToNext" in scene ? scene.transitionToNext : undefined;
    const transitionToNext = sceneTransition
      ? {
          type: sceneTransition.type,
          ...(sceneTransition.durationSec !== undefined
            ? { durationSec: sceneTransition.durationSec }
            : {}),
        }
      : undefined;
    const leadInSec = "leadInSec" in scene ? scene.leadInSec : undefined;
    const trailOutSec = "trailOutSec" in scene ? scene.trailOutSec : undefined;

    return {
      sceneId: scene.id,
      durationSec: getScriptSceneDurationSec(scene),
      ...(gapBeforeSec > 0 ? { gapBeforeSec } : {}),
      ...(scene.gapAfterSec !== undefined ? { gapAfterSec: scene.gapAfterSec } : {}),
      ...(leadInSec !== undefined ? { leadInSec } : {}),
      ...(trailOutSec !== undefined ? { trailOutSec } : {}),
      ...(transitionToNext !== undefined ? { transitionToNext } : {}),
    };
  });
};

export const compileScriptScenes = (project: InputProjectV1): InputProjectV1 => {
  const parsedProject = InputProjectV1Schema.parse(project);
  validateScriptSections(parsedProject.script);
  if (parsedProject.script.length === 0) {
    return parsedProject;
  }

  const projectWithDefaults = applyScriptDefaults(parsedProject);
  collectSceneAnalysisRequirements(projectWithDefaults.script);
  const target = resolveCompileTarget(projectWithDefaults);

  const placementsBySceneId = new Map(
    buildTimeline(createTimelineRequests(projectWithDefaults)).map((placement) => [placement.sceneId, placement]),
  );
  const compiledScenes = projectWithDefaults.script.flatMap((scriptScene) => {
    const placement = placementsBySceneId.get(scriptScene.id);
    if (!placement) {
      throw createCompilerError(
        "INVALID_TIMELINE",
        `Timeline did not produce a placement for script scene "${scriptScene.id}".`,
        `script.${scriptScene.id}`,
      );
    }

    if (scriptScene.type === "explained_sequence") {
      return compileExplainedScriptScene(
        projectWithDefaults,
        scriptScene,
        placement,
      );
    }

    return [compileScriptScene(scriptScene, placement, target)];
  });

  return InputProjectV1Schema.parse({
    ...projectWithDefaults,
    scenes: [...projectWithDefaults.scenes, ...compiledScenes],
    script: [],
  });
};
