import {
  InputProjectV1Schema,
  getOutputTargetPresetV1,
  type InputLayerV1,
  type InputProjectV1,
  type InputSceneV1,
  type InputTimeExpressionV1,
  type OutputTargetV1,
} from "@vedit/contracts";

import { createCompilerError } from "../errors.js";
import { resolveLayoutTokens } from "./resolve-layout.js";

const getSceneStartSec = (scene: InputSceneV1, fallbackStartSec: number): number => {
  if (!scene.start) {
    return fallbackStartSec;
  }

  if (scene.start.type !== "absolute") {
    throw createCompilerError(
      "TIMING_REFERENCE_NOT_FOUND",
      `Scene "${scene.id}" start must be absolute in Phase 3A scene flattening.`,
    );
  }

  return scene.start.sec;
};

const getSceneDurationSec = (scene: InputSceneV1): number => {
  if (scene.durationSec !== undefined) {
    return scene.durationSec;
  }

  if (scene.start?.type === "absolute" && scene.end?.type === "absolute") {
    const durationSec = scene.end.sec - scene.start.sec;
    if (durationSec <= 0) {
      throw createCompilerError(
        "INVALID_DURATION",
        `Scene "${scene.id}" end must be greater than start.`,
      );
    }

    return durationSec;
  }

  const maxAbsoluteEndSec = scene.layers.reduce((maxEndSec, layer) => {
    return layer.end.type === "absolute" ? Math.max(maxEndSec, layer.end.sec) : maxEndSec;
  }, 0);

  if (maxAbsoluteEndSec <= 0 && scene.layers.length > 0) {
    throw createCompilerError(
      "INVALID_DURATION",
      `Scene "${scene.id}" must declare durationSec when layer end times are not absolute.`,
    );
  }

  return maxAbsoluteEndSec;
};

const offsetSceneTime = (
  time: InputTimeExpressionV1,
  sceneStartSec: number,
  localLayerIds: Set<string>,
  sceneId: string,
): InputTimeExpressionV1 => {
  if (time.type === "absolute") {
    return {
      ...time,
      sec: time.sec + sceneStartSec,
    };
  }

  if (time.type === "relative") {
    const match = /^(.+)\.(start|end)$/.exec(time.ref);
    if (!match) {
      return time;
    }

    const layerId = match[1];
    const anchor = match[2];
    if (!layerId || !anchor || !localLayerIds.has(layerId)) {
      return time;
    }

    return {
      ...time,
      ref: `${sceneId}.${layerId}.${anchor}`,
    };
  }

  return time;
};

const prefixSceneLayer = (
  layer: InputLayerV1,
  scene: InputSceneV1,
  sceneStartSec: number,
  localLayerIds: Set<string>,
): InputLayerV1 => {
  const prefixedLayer = structuredClone(layer);
  prefixedLayer.id = `${scene.id}.${layer.id}`;
  prefixedLayer.name = `${scene.title ?? scene.id} / ${layer.name}`;
  prefixedLayer.start = offsetSceneTime(layer.start, sceneStartSec, localLayerIds, scene.id);
  prefixedLayer.end = offsetSceneTime(layer.end, sceneStartSec, localLayerIds, scene.id);

  prefixedLayer.effects = prefixedLayer.effects.map((effect) => {
    const prefixedEffect = structuredClone(effect);

    if ("id" in prefixedEffect) {
      prefixedEffect.id = `${scene.id}.${prefixedEffect.id}`;
    }

    if (prefixedEffect.start) {
      prefixedEffect.start = offsetSceneTime(
        prefixedEffect.start,
        sceneStartSec,
        localLayerIds,
        scene.id,
      );
    }

    if (prefixedEffect.end) {
      prefixedEffect.end = offsetSceneTime(
        prefixedEffect.end,
        sceneStartSec,
        localLayerIds,
        scene.id,
      );
    }

    return prefixedEffect;
  });

  return prefixedLayer;
};

const flattenScenes = (project: InputProjectV1): InputLayerV1[] => {
  const layers = [...project.layers];
  let sceneCursorSec = 0;

  for (const scene of project.scenes) {
    const sceneStartSec = getSceneStartSec(scene, sceneCursorSec);
    const sceneDurationSec = getSceneDurationSec(scene);
    const localLayerIds = new Set(scene.layers.map((layer) => layer.id));

    layers.push(
      ...scene.layers.map((layer) => prefixSceneLayer(layer, scene, sceneStartSec, localLayerIds)),
    );

    sceneCursorSec = sceneStartSec + sceneDurationSec;
  }

  return layers;
};

const selectOutputTarget = (project: InputProjectV1): OutputTargetV1 | undefined => {
  if (project.target) {
    return project.target;
  }

  if (project.selectedTargetId) {
    const declaredTarget = project.targets.find((target) => target.id === project.selectedTargetId);
    return declaredTarget ?? getOutputTargetPresetV1(project.selectedTargetId);
  }

  if (project.targets.length === 1) {
    return project.targets[0];
  }

  return undefined;
};

const assertUniqueLayerIds = (project: InputProjectV1): void => {
  const seenLayerIds = new Set<string>();

  for (const layer of project.layers) {
    if (seenLayerIds.has(layer.id)) {
      throw new Error(`Duplicate layer id "${layer.id}". Layer ids must be unique.`);
    }

    seenLayerIds.add(layer.id);
  }
};

export const normalizeInputProject = (project: InputProjectV1): InputProjectV1 => {
  const parsedProject = InputProjectV1Schema.parse(project);
  const selectedTarget = selectOutputTarget(parsedProject);
  const projectWithTarget = InputProjectV1Schema.parse({
    ...parsedProject,
    ...(selectedTarget
      ? {
          resolution: {
            width: selectedTarget.width,
            height: selectedTarget.height,
          },
          fps: selectedTarget.fps,
          target: selectedTarget,
        }
      : {}),
  });
  const layoutResolvedProject = resolveLayoutTokens(projectWithTarget);
  const normalizedProject = InputProjectV1Schema.parse({
    ...layoutResolvedProject,
    layers: flattenScenes(layoutResolvedProject),
    scenes: [],
  });

  assertUniqueLayerIds(normalizedProject);
  return normalizedProject;
};
