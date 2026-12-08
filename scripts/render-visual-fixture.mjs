import { mkdir, readFile, rm, rmdir, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { promisify } from "node:util";

import { stageRenderProjectAssets } from "@vedit/assets";
import { compile } from "@vedit/compiler";
import { loadRuntimeConfig } from "@vedit/config";
import { InputProjectV1Schema } from "@vedit/contracts";
import { renderVideo } from "render-core";

import {
  createMalformedLegacyPreviewPath,
  createVisualPreviewPath,
} from "./visual-preview-paths.mjs";
import { recordSuccessfulPreview } from "./preview-record.mjs";

const fixtureArgument = process.argv[2] ?? "visual-transition-sequence.json";
const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const require = createRequire(import.meta.url);
const ffmpegInstaller = require("@ffmpeg-installer/ffmpeg");
const execFileAsync = promisify(execFile);
const fixturePath = path.resolve(
  repositoryRoot,
  fixtureArgument.includes(path.sep) || fixtureArgument.includes("/")
    ? fixtureArgument
    : path.join("examples/projects", fixtureArgument),
);
const fixtureName = path.basename(fixturePath, path.extname(fixturePath));
const fixtureOutputDir = path.join(
  repositoryRoot,
  "runtime",
  "visual-tests",
  fixtureName,
);
const previewPath = createVisualPreviewPath(fixtureOutputDir);
const malformedLegacyPreviewPath =
  createMalformedLegacyPreviewPath(fixtureOutputDir);
const config = loadRuntimeConfig();

const inputProject = InputProjectV1Schema.parse(
  JSON.parse(await readFile(fixturePath, "utf8")),
);
const renderProject = await compile({ type: "project", project: inputProject });

await rm(malformedLegacyPreviewPath, { force: true });
try {
  await rmdir(path.dirname(malformedLegacyPreviewPath));
} catch (error) {
  if (
    error?.code !== "ENOENT" &&
    error?.code !== "ENOTEMPTY" &&
    error?.code !== "EEXIST"
  ) {
    throw error;
  }
}

await mkdir(fixtureOutputDir, { recursive: true });
const staged = await stageRenderProjectAssets({
  project: renderProject,
  workspacePath: fixtureOutputDir,
  cacheRoot: config.cacheRoot,
});
await writeFile(
  path.join(fixtureOutputDir, "render-project.json"),
  `${JSON.stringify(staged.project, null, 2)}\n`,
  "utf8",
);

await renderVideo(staged.project, previewPath);

const projectDurationSec = Math.max(
  0.1,
  ...staged.project.layers.map((layer) => layer.end.sec),
);
await recordSuccessfulPreview({
  outputPath: previewPath,
  durationSec: projectDurationSec,
  fixtureName,
});

const transitionSec =
  staged.project.layers
    .flatMap((layer) => layer.effects)
    .find(
      (effect) =>
        effect.type === "opacity" &&
        effect.from === 1 &&
        effect.to === 0 &&
        effect.start?.type === "absolute",
    )?.start?.sec ?? projectDurationSec * 0.66;
const stills = [
  { name: "entry-frame.png", sec: Math.min(0.1, projectDurationSec / 4) },
  { name: "midpoint-frame.png", sec: projectDurationSec / 2 },
  { name: "transition-frame.png", sec: Math.min(projectDurationSec - 0.05, transitionSec + 0.05) },
];

for (const still of stills) {
  await execFileAsync(ffmpegInstaller.path, [
    "-y",
    "-ss",
    still.sec.toFixed(3),
    "-i",
    previewPath,
    "-frames:v",
    "1",
    path.join(fixtureOutputDir, still.name),
  ]);
}

console.log(`[visual-preview] ${previewPath}`);
