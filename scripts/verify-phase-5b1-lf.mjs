import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { compile } from "@vedit/compiler";
import {
  calculateMinimumSceneDuration,
  createRevealSchedule,
  resolveSceneChoreography,
} from "@vedit/compiler/choreography";
import { resolveSceneTheme } from "@vedit/compiler/themes";
import {
  InputProjectV1Schema,
  RenderProjectV1Schema,
} from "@vedit/contracts";

const fixtureRoot = path.resolve("examples/projects");
const longFormFixtures = [
  "visual-lf-desk-drop-slow.json",
  "visual-lf-desk-drop-custom.json",
  "visual-lf-chapter-card.json",
  "visual-lf-quote-card.json",
  "visual-lf-stat-bomb.json",
  "visual-lf-bullet-stack.json",
  "visual-lf-cinematic-pan.json",
];

const readFixture = async (name) =>
  InputProjectV1Schema.parse(
    JSON.parse(await readFile(path.join(fixtureRoot, name), "utf8")),
  );

const compileFixture = async (name) =>
  compile({ type: "project", project: await readFixture(name) });

const layer = (project, id) => {
  const found = project.layers.find((candidate) => candidate.id === id);
  assert.ok(found, `Expected layer ${id}`);
  return found;
};

const startSec = (value) => {
  assert.equal(value.type, "absolute");
  return value.sec;
};

const assertResolution = () => {
  const normal = resolveSceneChoreography({
    sceneId: "normal",
    sceneType: "desk_drop",
    sceneDurationSec: 20,
    itemCount: 3,
    includeHeader: true,
    pacing: "normal",
    durationFit: "strict",
  });
  const repeat = resolveSceneChoreography({
    sceneId: "normal",
    sceneType: "desk_drop",
    sceneDurationSec: 20,
    itemCount: 3,
    includeHeader: true,
    pacing: "normal",
    durationFit: "strict",
  });
  assert.deepEqual(normal, repeat);

  const custom = resolveSceneChoreography({
    sceneId: "custom",
    sceneType: "desk_drop",
    sceneDurationSec: 24,
    itemCount: 3,
    includeHeader: true,
    pacing: "slow",
    durationFit: "strict",
    choreography: {
      itemGapSec: 2.25,
      effectIntensity: 0.65,
      enterMotion: "slide_up",
    },
  });
  assert.equal(custom.itemGapSec, 2.25);
  assert.equal(custom.effectIntensity, 0.65);
  assert.equal(custom.enterMotion, "slide_up");
  assert.equal(custom.itemEnterSec, 0.75);

  const navalTheme = resolveSceneTheme("naval_archive");
  const fromTheme = resolveSceneChoreography({
    sceneId: "theme",
    sceneType: "desk_drop",
    sceneDurationSec: 24,
    itemCount: 3,
    includeHeader: true,
    durationFit: "strict",
    theme: navalTheme.choreography,
  });
  assert.equal(fromTheme.itemGapSec, 1.5);

  const explicitPacing = resolveSceneChoreography({
    sceneId: "precedence",
    sceneType: "desk_drop",
    sceneDurationSec: 20,
    itemCount: 3,
    includeHeader: true,
    pacing: "normal",
    durationFit: "strict",
    theme: navalTheme.choreography,
  });
  assert.equal(explicitPacing.itemGapSec, 0.9);

  const minimum = calculateMinimumSceneDuration({
    itemCount: 3,
    includeHeader: true,
    choreography: normal,
  });
  assert.equal(minimum, normal.requiredDurationSec);

  assert.throws(
    () =>
      resolveSceneChoreography({
        sceneId: "too-short",
        sceneType: "desk_drop",
        sceneDurationSec: 2,
        itemCount: 3,
        includeHeader: true,
        pacing: "slow",
        durationFit: "strict",
      }),
    (error) =>
      error?.code === "CHOREOGRAPHY_DURATION_EXCEEDED" &&
      error?.details?.sceneId === "too-short" &&
      error?.details?.requiredDurationSec > 2,
  );

  const compressed = resolveSceneChoreography({
    sceneId: "compressed",
    sceneType: "desk_drop",
    sceneDurationSec: 8,
    itemCount: 3,
    includeHeader: true,
    pacing: "slow",
    durationFit: "compress",
  });
  assert.equal(compressed.compressed, true);
  assert.ok(compressed.requiredDurationSec <= 8 + 1e-6);

  const invalidInput = {
    id: "negative-choreography",
    fps: 30,
    resolution: { width: 1920, height: 1080 },
    script: [{
      id: "bad",
      type: "impact_text",
      duration: 4,
      text: "Invalid",
      choreography: { itemGapSec: -1 },
    }],
  };
  assert.equal(InputProjectV1Schema.safeParse(invalidInput).success, false);
};

const assertCompiledFixtures = async () => {
  for (const fixtureName of longFormFixtures) {
    const first = await compileFixture(fixtureName);
    const second = await compileFixture(fixtureName);
    assert.equal(RenderProjectV1Schema.safeParse(first).success, true);
    assert.deepEqual(first, second);
    const serialized = JSON.stringify(first);
    for (const forbidden of [
      '"choreography"',
      '"pacing"',
      '"revealMode"',
      '"durationFit"',
      '"script"',
      '"scenes"',
    ]) {
      assert.equal(serialized.includes(forbidden), false);
    }
  }

  const deskProject = await compileFixture("visual-lf-desk-drop-slow.json");
  const deskTheme = resolveSceneTheme("naval_archive");
  const deskChoreography = resolveSceneChoreography({
    sceneId: "evidence",
    sceneType: "desk_drop",
    sceneDurationSec: 16,
    itemCount: 3,
    includeHeader: true,
    pacing: "slow",
    revealMode: "sequential",
    durationFit: "strict",
    theme: deskTheme.choreography,
  });
  const schedule = createRevealSchedule({
    itemCount: 3,
    includeHeader: true,
    choreography: deskChoreography,
  });
  const item1 = layer(deskProject, "evidence.item-1-image");
  const item2 = layer(deskProject, "evidence.item-2-image");
  const item3 = layer(deskProject, "evidence.item-3-image");
  assert.equal(startSec(item1.start), schedule.groups[0].startSec);
  assert.equal(startSec(item2.start), schedule.groups[1].startSec);
  assert.equal(startSec(item3.start), schedule.groups[2].startSec);
  assert.ok(schedule.groups[1].startSec >= schedule.groups[0].settleEndSec);
  assert.ok(
    schedule.groups[2].startSec >=
      schedule.groups[1].holdEndSec + deskChoreography.itemGapSec - 1e-6,
  );
  assert.ok(
    16 - deskChoreography.outroSec - schedule.finalHoldStartSec >=
      deskChoreography.finalHoldSec - 1e-6,
  );

  const chapter = await compileFixture("visual-lf-chapter-card.json");
  assert.ok(
    startSec(layer(chapter, "chapter.chapter").start) <
      startSec(layer(chapter, "chapter.title").start),
  );
  assert.ok(
    startSec(layer(chapter, "chapter.title").start) <
      startSec(layer(chapter, "chapter.subtitle").start),
  );

  const quote = await compileFixture("visual-lf-quote-card.json");
  const quoteContentLayers = quote.layers.filter(
    (candidate) =>
      candidate.id === "quote.quote" ||
      /^quote\.quote-line-\d+$/.test(candidate.id),
  );
  assert.ok(quoteContentLayers.length > 0);
  assert.ok(
    Math.min(...quoteContentLayers.map((candidate) => startSec(candidate.start))) <
      startSec(layer(quote, "quote.attribution").start),
  );
  assert.ok(
    startSec(layer(quote, "quote.attribution").start) <
      startSec(layer(quote, "quote.source").start),
  );

  const stat = await compileFixture("visual-lf-stat-bomb.json");
  assert.ok(
    startSec(layer(stat, "stat.stat").start) <
      startSec(layer(stat, "stat.label").start),
  );
  assert.ok(
    startSec(layer(stat, "stat.label").start) <
      startSec(layer(stat, "stat.supporting").start),
  );

  const bullets = await compileFixture("visual-lf-bullet-stack.json");
  const bulletStarts = [1, 2, 3, 4, 5].map((index) =>
    startSec(layer(bullets, `findings.bullet-${index}`).start),
  );
  assert.deepEqual(bulletStarts, [...bulletStarts].sort((a, b) => a - b));
  assert.equal(new Set(bulletStarts).size, bulletStarts.length);

  const cinematic = await compileFixture("visual-lf-cinematic-pan.json");
  const cinematicImage = layer(cinematic, "archive-pan.image");
  const zoomEffect = cinematicImage.effects.find(
    (effect) => effect.type === "zoom",
  );
  assert.ok(zoomEffect);
  assert.ok(startSec(zoomEffect.start) >= 1.2);
  assert.ok(startSec(zoomEffect.end) <= 8.8 + 1e-6);

  const legacy = await compile({
    type: "project",
    project: InputProjectV1Schema.parse(
      JSON.parse(
        await readFile(path.join(fixtureRoot, "visual-transition-sequence.json"), "utf8"),
      ),
    ),
  });
  assert.equal(RenderProjectV1Schema.safeParse(legacy).success, true);
};

assertResolution();
await assertCompiledFixtures();

console.log("phase-5b1-lf-verification-ok");
