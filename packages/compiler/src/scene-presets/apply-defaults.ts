import {
  InputProjectV1Schema,
  type InputProjectV1,
  type ScriptSceneV1,
} from "@vedit/contracts";

const applySceneDefaults = (
  scene: ScriptSceneV1,
  defaults: InputProjectV1["scriptDefaults"],
): ScriptSceneV1 => {
  const withStyle = {
    ...scene,
    ...(scene.style === undefined && defaults?.style !== undefined
      ? { style: defaults.style }
      : {}),
  };

  if (scene.type === "explained_sequence") {
    return withStyle;
  }

  return {
    ...withStyle,
    ...(scene.pacing === undefined && defaults?.pacing !== undefined
      ? { pacing: defaults.pacing }
      : {}),
    ...(scene.revealMode === undefined && defaults?.revealMode !== undefined
      ? { revealMode: defaults.revealMode }
      : {}),
    ...(scene.durationFit === undefined && defaults?.durationFit !== undefined
      ? { durationFit: defaults.durationFit }
      : {}),
  };
};

export const applyScriptDefaults = (
  project: InputProjectV1,
): InputProjectV1 =>
  InputProjectV1Schema.parse({
    ...project,
    script: project.script.map((scene) =>
      applySceneDefaults(scene, project.scriptDefaults),
    ),
  });
