import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import path from "node:path";

import { applyScriptDefaults, compile } from "@vedit/compiler";
import { resolveSceneTheme } from "@vedit/compiler/themes";
import { InputProjectV1Schema, RenderProjectV1Schema } from "@vedit/contracts";

const fixturePath = path.resolve(
  "examples/projects/ordered-script-foundation.json",
);

const readInput = async (projectPath) =>
  InputProjectV1Schema.parse(
    JSON.parse(await readFile(projectPath, "utf8")),
  );

const compileFile = async (projectPath) =>
  compile({ type: "project", project: await readInput(projectPath) });

const assertCompilerError = async (fn, expectedCode, expectedPath) => {
  try {
    await fn();
  } catch (error) {
    assert.equal(error?.code, expectedCode);
    if (expectedPath) assert.equal(error?.path, expectedPath);
    return error;
  }
  assert.fail(`Expected compiler error ${expectedCode}.`);
};

const assertDefaultsAndImmutability = async () => {
  const project = await readInput(fixturePath);
  const before = structuredClone(project);

  assert.equal(project.script[0].style, undefined);
  const resolved = applyScriptDefaults(project);
  assert.equal(resolved.script[0].style, "naval_archive");
  assert.equal(resolved.script[0].pacing, "normal");
  assert.equal(resolved.script[0].revealMode, "grouped");
  assert.equal(resolved.script[0].durationFit, "compress");
  assert.equal(resolved.script[4].style, "minimal_psychology");
  assert.equal(resolved.script[4].pacing, "fast");
  assert.equal(resolved.script[4].revealMode, "grouped");
  assert.deepEqual(project, before);

  await compile({ type: "project", project });
  assert.deepEqual(project, before);
};

const assertPresetFallback = async () => {
  const project = InputProjectV1Schema.parse({
    id: "preset-fallback",
    resolution: { width: 1920, height: 1080 },
    fps: 30,
    script: [
      {
        id: "fallback",
        type: "chapter_card",
        duration: 4,
        chapter: "01",
        title: "Preset fallback",
      },
    ],
  });
  const resolved = applyScriptDefaults(project);
  assert.equal(resolved.script[0].style, undefined);
  assert.equal(resolved.script[0].pacing, undefined);

  const output = await compile({ type: "project", project });
  const background = output.layers.find(
    (layer) => layer.id === "fallback.chapter-background",
  );
  assert.equal(
    background?.style?.backgroundColor,
    resolveSceneTheme(undefined).colors.background,
  );
};

const assertValidation = async () => {
  const duplicate = InputProjectV1Schema.parse({
    id: "duplicate-script-ids",
    resolution: { width: 1920, height: 1080 },
    fps: 30,
    script: [
      { id: "same", type: "impact_text", duration: 2, text: "One" },
      { id: "same", type: "impact_text", duration: 2, text: "Two" },
    ],
  });
  const duplicateError = await assertCompilerError(
    () => compile({ type: "project", project: duplicate }),
    "INVALID_COMPILE_INPUT",
    "script[1].id",
  );
  assert.deepEqual(duplicateError?.details, {
    sectionId: "same",
    sectionIndex: 1,
    firstSectionIndex: 0,
    field: "id",
  });

  const tooShort = InputProjectV1Schema.parse({
    id: "strict-duration",
    resolution: { width: 1920, height: 1080 },
    fps: 30,
    script: [
      {
        id: "short-bullets",
        type: "bullet_stack",
        duration: 0.5,
        durationFit: "strict",
        bullets: ["One", "Two", "Three"],
      },
    ],
  });
  await assertCompilerError(
    () => compile({ type: "project", project: tooShort }),
    "CHOREOGRAPHY_DURATION_EXCEEDED",
    "script.short-bullets.choreography",
  );

  const voiceoverDuration = InputProjectV1Schema.parse({
    id: "voiceover-duration",
    resolution: { width: 1920, height: 1080 },
    fps: 30,
    script: [
      {
        id: "unsupported-duration",
        type: "impact_text",
        duration: "voiceover",
        voiceover: "This text does not provide timing yet.",
        text: "Explicit timing required",
      },
    ],
  });
  await assertCompilerError(
    () => compile({ type: "project", project: voiceoverDuration }),
    "UNSUPPORTED_DURATION_MODE",
    "script.unsupported-duration.duration",
  );
};

const assertFixture = async () => {
  const first = await compileFile(fixturePath);
  const second = await compileFile(fixturePath);
  assert.deepEqual(first, second);
  assert.equal(RenderProjectV1Schema.safeParse(first).success, true);

  for (const field of ["script", "scriptDefaults", "scenes", "explainedVideo"]) {
    assert.equal(field in first, false);
  }

  const expectedWindows = [
    ["opening.", 0, 4],
    ["archive-image.", 4, 11],
    ["design-principles.", 11, 19],
    ["decisive-stat.", 19, 24],
    ["closing-quote.", 24, 30],
  ];
  for (const [prefix, expectedStart, expectedEnd] of expectedWindows) {
    const layers = first.layers.filter((layer) => layer.id.startsWith(prefix));
    assert.ok(layers.length > 0, `Expected layers for ${prefix}`);
    assert.equal(Math.min(...layers.map((layer) => layer.start.sec)), expectedStart);
    assert.equal(Math.max(...layers.map((layer) => layer.end.sec)), expectedEnd);
  }
  assert.equal(Math.max(...first.layers.map((layer) => layer.end.sec)), 30);

  for (let sec = 0.1; sec < 30; sec += 0.25) {
    assert.ok(
      first.layers.some(
        (layer) =>
          layer.type !== "audio" &&
          layer.start.sec <= sec &&
          layer.end.sec > sec,
      ),
      `Expected a visible layer at ${sec.toFixed(2)}s`,
    );
  }

  const cinematic = first.layers.find(
    (layer) => layer.id === "archive-image.image",
  );
  assert.equal(cinematic?.type, "image");
  assert.equal(cinematic?.style?.objectFit, "cover");
  assert.equal(path.isAbsolute(cinematic?.assetId ?? ""), true);
  await access(cinematic.assetId);

  const openingBackground = first.layers.find(
    (layer) => layer.id === "opening.chapter-background",
  );
  const quoteBackground = first.layers.find(
    (layer) => layer.id === "closing-quote.quote-background",
  );
  assert.equal(
    openingBackground?.style?.backgroundColor,
    resolveSceneTheme("naval_archive").colors.background,
  );
  assert.equal(
    quoteBackground?.style?.backgroundColor,
    resolveSceneTheme("minimal_psychology").colors.background,
  );
  assert.ok(first.layers.some((layer) => layer.id === "decisive-stat.stat"));
  assert.ok(first.layers.some((layer) => layer.id === "closing-quote.attribution"));
};

const assertCompatibility = async () => {
  for (const projectPath of [
    "examples/projects/layout-token-project.json",
    "examples/projects/script-scene-project.json",
    "examples/projects/visual-explained-government.json",
  ]) {
    const output = await compileFile(path.resolve(projectPath));
    assert.equal(RenderProjectV1Schema.safeParse(output).success, true);
    assert.ok(output.layers.length > 0);
  }
};

await assertDefaultsAndImmutability();
await assertPresetFallback();
await assertValidation();
await assertFixture();
await assertCompatibility();

console.log("ordered-script-foundation-verification-ok");
