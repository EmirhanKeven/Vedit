import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { compile } from "@vedit/compiler";
import { TimelineBuilder } from "@vedit/compiler/timeline";
import { resolveSceneTheme } from "@vedit/compiler/themes";
import { InputProjectV1Schema, RenderProjectV1Schema } from "@vedit/contracts";

const readProject = async (projectPath) => {
  const fileContents = await readFile(projectPath, "utf8");
  return JSON.parse(fileContents);
};

const compileProjectFile = async (projectPath) => {
  const project = InputProjectV1Schema.parse(await readProject(projectPath));
  return compile({ type: "project", project });
};

const assertCompilerErrorCode = async (fn, expectedCode) => {
  try {
    await fn();
  } catch (error) {
    assert.equal(error?.code, expectedCode);
    return;
  }

  assert.fail(`Expected compiler error code ${expectedCode}.`);
};

const assertSyncCompilerErrorCode = (fn, expectedCode) => {
  try {
    fn();
  } catch (error) {
    assert.equal(error?.code, expectedCode);
    return;
  }

  assert.fail(`Expected compiler error code ${expectedCode}.`);
};

const assertTimeline = () => {
  const builder = new TimelineBuilder();

  assert.deepEqual(
    builder.resolve([
      { sceneId: "a", durationSec: 2 },
      { sceneId: "b", durationSec: 3 },
      { sceneId: "c", durationSec: 1 },
    ]).map(({ sceneId, startSec, endSec }) => ({ sceneId, startSec, endSec })),
    [
      { sceneId: "a", startSec: 0, endSec: 2 },
      { sceneId: "b", startSec: 2, endSec: 5 },
      { sceneId: "c", startSec: 5, endSec: 6 },
    ],
  );

  assert.deepEqual(
    builder.resolve([
      { sceneId: "a", durationSec: 2, gapAfterSec: 0.5 },
      { sceneId: "b", durationSec: 2, gapBeforeSec: 0.25 },
    ]).map(({ sceneId, startSec, endSec }) => ({ sceneId, startSec, endSec })),
    [
      { sceneId: "a", startSec: 0, endSec: 2 },
      { sceneId: "b", startSec: 2.75, endSec: 4.75 },
    ],
  );

  const crossfade = builder.resolve([
    { sceneId: "a", durationSec: 4, transitionToNext: { type: "crossfade", durationSec: 1 } },
    { sceneId: "b", durationSec: 3 },
  ]);
  assert.equal(crossfade[1].startSec, 3);
  assert.equal(crossfade[0].transitionOut.type, "crossfade");
  assert.equal(crossfade[1].transitionIn.durationSec, 1);

  const cuts = builder.resolve([
    { sceneId: "a", durationSec: 4, transitionToNext: { type: "cut" } },
    { sceneId: "b", durationSec: 3 },
  ]);
  assert.equal(cuts[1].startSec, 4);
  assert.equal(cuts[0].transitionOut.type, "cut");

  assertSyncCompilerErrorCode(
    () =>
      builder.resolve([
        { sceneId: "bad", durationSec: 1, transitionToNext: { type: "crossfade", durationSec: 1 } },
        { sceneId: "next", durationSec: 1 },
      ]),
    "INVALID_TIMELINE",
  );

  assert.deepEqual(
    builder.resolve([
      { sceneId: "first", durationSec: 1 },
      { sceneId: "second", durationSec: 1 },
    ]).map((placement) => placement.sceneId),
    ["first", "second"],
  );
};

const assertThemes = async () => {
  assert.equal(resolveSceneTheme(undefined).id, "default");
  assertSyncCompilerErrorCode(() => resolveSceneTheme("unknown_theme"), "UNKNOWN_THEME");

  const dark = await compileProjectFile(path.resolve("examples/projects/desk-drop-dark-lore.json"));
  const naval = await compileProjectFile(path.resolve("examples/projects/desk-drop-naval-archive.json"));
  const darkStructural = dark.layers.map((layer) => `${layer.id}:${layer.type}`);
  const navalStructural = naval.layers.map((layer) => `${layer.id}:${layer.type}`);

  assert.deepEqual(darkStructural, navalStructural);
  assert.notDeepEqual(
    dark.layers.map((layer) => layer.style).filter(Boolean),
    naval.layers.map((layer) => layer.style).filter(Boolean),
  );
};

const assertCompiler = async () => {
  const scriptProject = InputProjectV1Schema.parse(
    await readProject(path.resolve("examples/projects/script-scene-project.json")),
  );
  const scriptRenderProject = await compile({ type: "project", project: scriptProject });
  assert.equal(RenderProjectV1Schema.safeParse(scriptRenderProject).success, true);
  assert.ok(scriptRenderProject.layers.length > 0);
  assert.equal("script" in scriptRenderProject, false);
  assert.equal("scenes" in scriptRenderProject, false);
  assert.ok(scriptRenderProject.layers.some((layer) => layer.id === "desk_specs.item-1-image"));

  const legacyRenderProject = await compileProjectFile(path.resolve("examples/projects/layout-token-project.json"));
  assert.ok(legacyRenderProject.layers.length > 0);

  await assertCompilerErrorCode(
    () =>
      compile({
        type: "project",
        project: {
          id: "voiceover-duration-rejection",
          fps: 30,
          resolution: { width: 1920, height: 1080 },
          script: [
            {
              id: "needs-analysis",
              type: "impact_text",
              text: "NEEDS ANALYSIS",
              voiceover: "Duration should come from future analysis.",
              duration: "voiceover",
            },
          ],
        },
      }),
    "UNSUPPORTED_DURATION_MODE",
  );
};

await assertCompiler();
assertTimeline();
await assertThemes();

console.log("phase-5a1-verification-ok");
