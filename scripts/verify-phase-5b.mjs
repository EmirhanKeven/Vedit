import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { compile } from "@vedit/compiler";
import { resolveMotionPreset } from "@vedit/compiler/motion";
import { resolveSceneTheme } from "@vedit/compiler/themes";
import { resolveTypography, wrapTypographyText } from "@vedit/compiler/typography";
import {
  InputProjectV1Schema,
  RenderProjectV1Schema,
  VERTICAL_SHORT_9_16_TARGET_V1,
  YOUTUBE_HORIZONTAL_16_9_TARGET_V1,
} from "@vedit/contracts";

import {
  createMalformedLegacyPreviewPath,
  createVisualPreviewPath,
} from "./visual-preview-paths.mjs";

const fixtureRoot = path.resolve("examples/projects");
const fixtureNames = [
  "visual-dark-lore-cinematic-pan.json",
  "visual-naval-archive-desk-drop.json",
  "visual-minimal-psychology-quote-card.json",
  "visual-sci-fi-stat-bomb.json",
  "visual-chapter-card.json",
  "visual-vertical-impact-text.json",
  "visual-transition-sequence.json",
];

const readProject = async (name) =>
  InputProjectV1Schema.parse(
    JSON.parse(await readFile(path.join(fixtureRoot, name), "utf8")),
  );

const compileFixture = async (name) =>
  compile({ type: "project", project: await readProject(name) });

const assertTypography = () => {
  const theme = resolveSceneTheme("default");
  const horizontal = resolveTypography("display", theme, YOUTUBE_HORIZONTAL_16_9_TARGET_V1);
  const vertical = resolveTypography("display", theme, VERTICAL_SHORT_9_16_TARGET_V1);

  assert.ok(horizontal.fontSize > 0);
  assert.ok(vertical.fontSize > 0);
  assert.notEqual(horizontal.fontSize, vertical.fontSize);
  assert.notEqual(horizontal.maxCharactersPerLine, vertical.maxCharactersPerLine);
  const wrapped = wrapTypographyText(
    "A long visual statement that must wrap inside a safe readable measure",
    vertical,
  );
  assert.ok(wrapped.includes("\n"));
  assert.ok(wrapped.split("\n").length <= vertical.maxLines);
  assert.ok(
    wrapTypographyText("SUPERCALIFRAGILISTICEXPIALIDOCIOUS", vertical)
      .split("\n")
      .every((line) => line.length <= vertical.maxCharactersPerLine),
  );
};

const assertMotion = () => {
  const theme = resolveSceneTheme("dark_lore");
  const first = resolveMotionPreset({
    id: "stable",
    preset: "card_drop",
    startSec: 0,
    theme,
  });
  const second = resolveMotionPreset({
    id: "stable",
    preset: "card_drop",
    startSec: 0,
    theme,
  });

  assert.deepEqual(first, second);
  assert.ok(first.effects.some((effect) => effect.type === "opacity"));
  assert.ok(first.effects.some((effect) => effect.type === "pan"));
  assert.ok(first.effects.some((effect) => effect.type === "zoom"));
};

const assertVisualPreviewPaths = () => {
  const fixtureOutputDir = path.resolve(
    "runtime",
    "visual-tests",
    "visual-transition-sequence",
  );
  const previewPath = createVisualPreviewPath(fixtureOutputDir);
  const malformedPath = createMalformedLegacyPreviewPath(fixtureOutputDir);

  assert.equal(path.basename(previewPath), "preview.mp4");
  assert.equal(path.dirname(previewPath), fixtureOutputDir);
  assert.notEqual(previewPath, malformedPath);
  assert.notEqual(path.basename(previewPath), ".mp4");
  assert.equal(previewPath.includes(`${path.sep}preview${path.sep}.mp4`), false);

  const windowsFixtureOutputDir =
    "C:\\Vedit\\runtime\\visual-tests\\visual-transition-sequence";
  const windowsPreviewPath = createVisualPreviewPath(
    windowsFixtureOutputDir,
    path.win32,
  );
  assert.equal(
    windowsPreviewPath,
    "C:\\Vedit\\runtime\\visual-tests\\visual-transition-sequence\\preview.mp4",
  );
  assert.equal(path.win32.basename(windowsPreviewPath), "preview.mp4");
  assert.equal(path.win32.dirname(windowsPreviewPath), windowsFixtureOutputDir);
};

const assertProjectBounds = (project) => {
  const { width, height } = project.resolution;
  for (const layer of project.layers) {
    if (layer.type === "text") {
      assert.ok(layer.fontSize > 0 && Number.isFinite(layer.fontSize));
      assert.ok(layer.position.x >= 0 && layer.position.x <= width);
      assert.ok(layer.position.y >= 0 && layer.position.y <= height);
    }
    if (layer.type === "image" && layer.position) {
      assert.ok(layer.position.x >= 0 && layer.position.x <= width);
      assert.ok(layer.position.y >= 0 && layer.position.y <= height);
    }
  }
};

const assertFixtures = async () => {
  for (const fixtureName of fixtureNames) {
    const first = await compileFixture(fixtureName);
    const second = await compileFixture(fixtureName);
    assert.equal(RenderProjectV1Schema.safeParse(first).success, true);
    assert.deepEqual(first, second);
    assert.ok(first.layers.length > 0);
    assert.equal("script" in first, false);
    assert.equal("scenes" in first, false);
    assertProjectBounds(first);
  }

  const cinematic = await compileFixture("visual-dark-lore-cinematic-pan.json");
  const cinematicImage = cinematic.layers.find((layer) => layer.id === "cinematic.image");
  assert.equal(cinematicImage?.type, "image");
  assert.equal(cinematicImage?.style?.objectFit, "cover");
  assert.ok(cinematicImage?.effects.some((effect) => effect.type === "zoom"));

  const desk = await compileFixture("visual-naval-archive-desk-drop.json");
  assert.equal(
    desk.layers.filter((layer) => /desk\.item-\d+-image$/.test(layer.id)).length,
    6,
  );

  const transitionProject = await compileFixture("visual-transition-sequence.json");
  const firstSceneLayers = transitionProject.layers.filter((layer) => layer.id.startsWith("one."));
  const secondSceneLayers = transitionProject.layers.filter((layer) => layer.id.startsWith("two."));
  assert.ok(
    firstSceneLayers.some((layer) =>
      layer.effects.some(
        (effect) => effect.type === "opacity" && effect.from === 1 && effect.to === 0,
      ),
    ),
  );
  assert.ok(
    secondSceneLayers.some((layer) =>
      layer.effects.some(
        (effect) => effect.type === "opacity" && effect.from === 0 && effect.to === 1,
      ),
    ),
  );

  const legacy = await compile({
    type: "project",
    project: InputProjectV1Schema.parse(
      JSON.parse(
        await readFile(path.join(fixtureRoot, "layout-token-project.json"), "utf8"),
      ),
    ),
  });
  assert.equal(RenderProjectV1Schema.safeParse(legacy).success, true);
};

assertTypography();
assertMotion();
assertVisualPreviewPaths();
await assertFixtures();

console.log("phase-5b-verification-ok");
