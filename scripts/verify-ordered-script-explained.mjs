import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { stageRenderProjectAssets } from "@vedit/assets";
import { applyScriptDefaults, compile } from "@vedit/compiler";
import { InputProjectV1Schema, RenderProjectV1Schema } from "@vedit/contracts";

const fixture = InputProjectV1Schema.parse(
  JSON.parse(await readFile("examples/projects/ordered-script-explained.json", "utf8")),
);
const compileProject = (project) => compile({ type: "project", project });
const sec = (time) => time.sec;
const flattenLayers = (project) =>
  project.layers.flatMap((layer) =>
    layer.type === "group" ? layer.children : [layer],
  );

const rendered = await compileProject(fixture);
const defaulted = applyScriptDefaults(fixture);
assert.equal(defaulted.script[1].style, "naval_archive");
assert.equal(fixture.script[1].style, undefined);
const allLayers = flattenLayers(rendered);
assert.ok(allLayers.some((layer) => layer.id.startsWith("opening.")));
assert.ok(allLayers.some((layer) => layer.id.startsWith("ship-anatomy-ex-001.")));
assert.ok(allLayers.some((layer) => layer.id.startsWith("closing.")));
assert.ok(
  allLayers
    .filter((layer) => layer.id.startsWith("ship-anatomy-ex-"))
    .every((layer) => sec(layer.start) >= 4),
);
assert.ok(
  allLayers.some(
    (layer) =>
      layer.id.startsWith("ship-anatomy-ex-") &&
      layer.effects.some(
        (effect) => effect.start && sec(effect.start) >= 4,
      ),
  ),
);
assert.equal(Math.max(...rendered.layers.map((layer) => sec(layer.end))), 38);
assert.equal("script" in rendered, false);
assert.equal("scriptDefaults" in rendered, false);
assert.equal("explainedVideo" in rendered, false);
assert.doesNotThrow(() => RenderProjectV1Schema.parse(rendered));

const explainedSection = fixture.script.find(
  (section) => section.type === "explained_sequence",
);
assert.ok(explainedSection);

const duplicateSequenceProject = structuredClone(fixture);
duplicateSequenceProject.script = [
  structuredClone(explainedSection),
  {
    ...structuredClone(explainedSection),
    id: "second-sequence",
    gapBeforeSec: 2,
  },
];
const duplicateSequenceRender = await compileProject(
  InputProjectV1Schema.parse(duplicateSequenceProject),
);
const duplicateIds = duplicateSequenceRender.layers.map((layer) => layer.id);
assert.equal(new Set(duplicateIds).size, duplicateIds.length);
assert.ok(duplicateIds.some((id) => id.startsWith("ship-anatomy-ex-")));
assert.ok(duplicateIds.some((id) => id.startsWith("second-sequence-ex-")));
const secondLayers = flattenLayers(duplicateSequenceRender).filter((layer) =>
  layer.id.startsWith("second-sequence-ex-"),
);
assert.ok(secondLayers.length > 0);
assert.ok(secondLayers.every((layer) => sec(layer.start) >= 30));

const expectCompilerError = async (project, code, pathFragment) => {
  await assert.rejects(
    () => compileProject(InputProjectV1Schema.parse(project)),
    (error) =>
      error?.code === code && String(error?.path).includes(pathFragment),
  );
};

const missingReference = structuredClone(fixture);
missingReference.script[1].focusOrder = ["hull", "missing", "guns"];
await expectCompilerError(
  missingReference,
  "INVALID_COMPILE_INPUT",
  "focusOrder[1]",
);

const duplicateReference = structuredClone(fixture);
duplicateReference.script[1].focusOrder = ["hull", "hull", "guns"];
await expectCompilerError(
  duplicateReference,
  "INVALID_COMPILE_INPUT",
  "focusOrder[1]",
);

const wrongDuration = structuredClone(fixture);
wrongDuration.script[1].duration = 27.5;
await expectCompilerError(wrongDuration, "INVALID_DURATION", "duration");

const incompatiblePresetSetting = structuredClone(fixture);
incompatiblePresetSetting.script[1].pacing = "fast";
assert.throws(
  () => InputProjectV1Schema.parse(incompatiblePresetSetting),
  /unrecognized key/i,
);

const legacyExplained = InputProjectV1Schema.parse(
  JSON.parse(await readFile("examples/projects/visual-explained-government.json", "utf8")),
);
const legacyRendered = await compileProject(legacyExplained);
assert.ok(legacyRendered.layers.some((layer) => layer.id.startsWith("ex-")));

const workspaceRoot = await mkdtemp(path.join(os.tmpdir(), "vedit-nested-assets-"));
try {
  const staged = await stageRenderProjectAssets({
    project: rendered,
    workspacePath: path.join(workspaceRoot, "workspace"),
    cacheRoot: path.join(workspaceRoot, "cache"),
  });
  const nestedImages = staged.project.layers
    .filter((layer) => layer.type === "group")
    .flatMap((group) => group.children)
    .filter((layer) => layer.type === "image");
  assert.ok(nestedImages.length > 0);
  assert.ok(
    nestedImages.every((layer) =>
      path.normalize(layer.assetId).startsWith(
        path.normalize(path.join(workspaceRoot, "workspace", "assets")),
      ),
    ),
  );
  assert.ok(
    staged.manifest.assets.some((asset) =>
      asset.layerIds.some((id) => id.includes("ship-anatomy-ex-")),
    ),
  );
} finally {
  await rm(workspaceRoot, { recursive: true, force: true });
}

console.log("ordered-script-explained-verification-ok");
