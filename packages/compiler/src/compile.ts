import {
  InputProjectV1Schema,
  type InputProjectV1,
  type RenderJobInputV1,
  type RenderProjectV1,
  type TemplateRequestV1,
} from "@vedit/contracts";
import { v4 as uuidv4 } from "uuid";

import { compileExplainedVideo } from "./explained/index.js";
import { groupExplainedOverviewLayers } from "./explained/group-explained-overviews.js";
import { buildRenderProject } from "./pipeline/build-render-project.js";
import { expandTemplateIfNeeded } from "./pipeline/expand-template.js";
import { injectAnalysisIfNeeded } from "./pipeline/inject-analysis.js";
import { normalizeInputProject } from "./pipeline/normalize.js";
import { parseCompileInput } from "./pipeline/parse.js";
import { resolveProjectAssets } from "./pipeline/resolve-assets.js";
import { compileScriptScenes } from "./scene-presets/compile-script.js";
import { resolveTiming } from "./timing/resolver.js";

export type CompileInput =
  | { type: "project"; project: InputProjectV1 }
  | { type: "renderProject"; project: RenderProjectV1 }
  | { type: "templateRequest"; request: TemplateRequestV1 };

const withFreshProjectId = (project: InputProjectV1): InputProjectV1 => {
  return InputProjectV1Schema.parse({
    ...project,
    id: uuidv4(),
  });
};

const maybeRefreshInputProjectId = (
  input: RenderJobInputV1 | CompileInput,
  project: InputProjectV1,
): InputProjectV1 => {
  return input.type === "inputProject" ? withFreshProjectId(project) : project;
};

export async function compile(input: RenderJobInputV1 | CompileInput): Promise<RenderProjectV1> {
  const parsedInput = parseCompileInput(input);

  if (parsedInput.type === "renderProject") {
    return buildRenderProject(parsedInput.project);
  }

  const expandedProject = await expandTemplateIfNeeded(parsedInput);
  const projectWithJobIdentity = maybeRefreshInputProjectId(input, expandedProject);
  const hasExplainedContent =
    Boolean(projectWithJobIdentity.explainedVideo) ||
    projectWithJobIdentity.script.some(
      (section) => section.type === "explained_sequence",
    );
  const explainedExpandedProject = compileExplainedVideo(projectWithJobIdentity);
  const scriptExpandedProject = compileScriptScenes(explainedExpandedProject);
  const normalizedProject = normalizeInputProject(scriptExpandedProject);
  const assetResolvedProject = resolveProjectAssets(normalizedProject);
  const projectWithAnalysis = await injectAnalysisIfNeeded(assetResolvedProject);
  const resolvedProject = resolveTiming(projectWithAnalysis);

  const renderProject = buildRenderProject(resolvedProject);
  return hasExplainedContent
    ? groupExplainedOverviewLayers(renderProject)
    : renderProject;
}

export { compileTemplate } from "./compile-template.js";
export { applyScriptDefaults } from "./scene-presets/apply-defaults.js";
export { validateScriptSections } from "./scene-presets/validate-script.js";
export { resolveTimeline, resolveTiming } from "./timing/resolver.js";
