import type { SceneStyleV1 } from "@vedit/contracts";

import { createCompilerError } from "../errors.js";
import { darkLoreTheme } from "./themes/dark-lore.js";
import { defaultTheme } from "./themes/default.js";
import { explainedCleanLightTheme } from "./themes/explained-clean-light.js";
import { minimalPsychologyTheme } from "./themes/minimal-psychology.js";
import { navalArchiveTheme } from "./themes/naval-archive.js";
import { sciFiHolomapTheme } from "./themes/sci-fi-holomap.js";
import type { SceneTheme } from "./types.js";

export const sceneThemeRegistry = new Map<SceneStyleV1, SceneTheme>([
  ["default", defaultTheme],
  ["dark_lore", darkLoreTheme],
  ["naval_archive", navalArchiveTheme],
  ["minimal_psychology", minimalPsychologyTheme],
  ["sci_fi_holomap", sciFiHolomapTheme],
  ["explained_clean_light", explainedCleanLightTheme],
]);

export const resolveSceneTheme = (style: SceneStyleV1 | undefined): SceneTheme => {
  const themeId = style ?? "default";
  const theme = sceneThemeRegistry.get(themeId);

  if (!theme) {
    throw createCompilerError("UNKNOWN_THEME", `Unknown scene style "${themeId}".`, "script.style");
  }

  return theme;
};
