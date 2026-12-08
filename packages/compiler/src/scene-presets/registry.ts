import type { ScenePresetScriptSceneV1, ScenePresetTypeV1 } from "@vedit/contracts";

import { compileBrollCycle } from "./presets/broll-cycle.js";
import { compileBulletStack } from "./presets/bullet-stack.js";
import { compileChapterCard } from "./presets/chapter-card.js";
import { compileCinematicImagePan } from "./presets/cinematic-image-pan.js";
import { compileDeskDrop } from "./presets/desk-drop.js";
import { compileImpactText } from "./presets/impact-text.js";
import { compileQuoteCard } from "./presets/quote-card.js";
import { compileStatBomb } from "./presets/stat-bomb.js";
import type { CompileScenePresetInput, ScenePresetCompiler } from "./types.js";

export const scenePresetRegistry: Record<ScenePresetTypeV1, ScenePresetCompiler> = {
  broll_cycle: compileBrollCycle as ScenePresetCompiler,
  cinematic_image_pan: compileCinematicImagePan as ScenePresetCompiler,
  impact_text: compileImpactText as ScenePresetCompiler,
  stat_bomb: compileStatBomb as ScenePresetCompiler,
  quote_card: compileQuoteCard as ScenePresetCompiler,
  bullet_stack: compileBulletStack as ScenePresetCompiler,
  chapter_card: compileChapterCard as ScenePresetCompiler,
  desk_drop: compileDeskDrop as ScenePresetCompiler,
};

export const compileScenePreset = (input: CompileScenePresetInput<ScenePresetScriptSceneV1>) => {
  return scenePresetRegistry[input.scene.type](input);
};
