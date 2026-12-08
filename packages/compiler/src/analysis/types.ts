import type { ScriptSceneV1 } from "@vedit/contracts";

export type SceneAnalysisRequirement =
  | {
      type: "voiceover_duration";
      sceneId: string;
      voiceover: string;
    }
  | {
      type: "phrase_timing";
      sceneId: string;
      phrase: string;
      voiceover: string;
    };

export type CompileAnalysisContext = {
  requirements: SceneAnalysisRequirement[];
};

export type UnresolvedDurationMode = "voiceover";

export const collectSceneAnalysisRequirements = (
  scenes: ScriptSceneV1[],
): CompileAnalysisContext => {
  const requirements: SceneAnalysisRequirement[] = [];

  for (const scene of scenes) {
    if (scene.duration === "voiceover" && scene.voiceover) {
      requirements.push({
        type: "voiceover_duration",
        sceneId: scene.id,
        voiceover: scene.voiceover,
      });
    }

    for (const override of "overrides" in scene ? scene.overrides : []) {
      if (scene.voiceover) {
        requirements.push({
          type: "phrase_timing",
          sceneId: scene.id,
          phrase: override.phrase,
          voiceover: scene.voiceover,
        });
      }
    }
  }

  return { requirements };
};
