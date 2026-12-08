import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { compile } from "@vedit/compiler";
import {
  InputProjectV1Schema,
  RenderProjectV1Schema,
} from "@vedit/contracts";

const fixtureRoot = path.resolve("examples/projects");
const fixtureNames = [
  "visual-lf-desk-drop-slow.json",
  "visual-lf-desk-drop-custom.json",
  "visual-lf-archive-record-accumulation.json",
  "visual-lf-chapter-card.json",
  "visual-lf-quote-card.json",
  "visual-lf-stat-bomb.json",
  "visual-lf-cinematic-pan.json",
  "visual-lf-bullet-stack.json",
];

const readFixture = async (name) =>
  InputProjectV1Schema.parse(
    JSON.parse(await readFile(path.join(fixtureRoot, name), "utf8")),
  );

const compileFixture = async (name) =>
  compile({ type: "project", project: await readFixture(name) });

const absoluteSec = (time) => {
  assert.equal(time?.type, "absolute");
  return time.sec;
};

const getLayer = (project, id) => {
  const result = project.layers.find((layer) => layer.id === id);
  assert.ok(result, `Expected layer ${id}`);
  return result;
};

const assertNoGrammarLeak = (project) => {
  const serialized = JSON.stringify(project);
  for (const field of [
    "accumulationMode",
    "quoteRevealMode",
    "quoteRevealSpeed",
    "statRevealStyle",
    "motionMode",
    "choreography",
    "pacing",
    "revealMode",
    "durationFit",
  ]) {
    assert.equal(serialized.includes(`"${field}"`), false);
  }
};

const assertFixtureDeterminism = async () => {
  for (const name of fixtureNames) {
    const first = await compileFixture(name);
    const second = await compileFixture(name);
    assert.equal(RenderProjectV1Schema.safeParse(first).success, true);
    assert.deepEqual(first, second);
    assertNoGrammarLeak(first);
  }
};

const assertDeskBehavior = async () => {
  const accumulated = await compileFixture("visual-lf-desk-drop-slow.json");
  for (let index = 1; index <= 3; index += 1) {
    const image = getLayer(accumulated, `evidence.item-${index}-image`);
    const label = getLayer(accumulated, `evidence.item-${index}-label`);
    assert.equal(absoluteSec(image.end), 16);
    assert.equal(absoluteSec(label.end), 16);
    assert.equal(
      image.effects.some((effect) => effect.type === "shake"),
      false,
    );

    const stableScale = image.effects.find(
      (effect) =>
        effect.type === "zoom" && effect.id?.endsWith("-stable-scale"),
    );
    assert.ok(stableScale);
    assert.equal(stableScale.from, 1);
    assert.equal(stableScale.to, 1);

    const rotationHold = image.effects.find(
      (effect) =>
        effect.type === "pivotRotate" &&
        effect.id?.endsWith("-rotate-hold"),
    );
    if (rotationHold) {
      assert.equal(rotationHold.fromAngle, rotationHold.toAngle);
    }
  }

  const replaced = await compileFixture("visual-lf-desk-drop-custom.json");
  const firstImage = getLayer(replaced, "custom-evidence.item-1-image");
  const secondImage = getLayer(replaced, "custom-evidence.item-2-image");
  assert.equal(absoluteSec(firstImage.end), absoluteSec(secondImage.start));
  assert.ok(absoluteSec(firstImage.end) < 18);

  const archive = await compileFixture(
    "visual-lf-archive-record-accumulation.json",
  );
  for (let index = 1; index <= 3; index += 1) {
    assert.equal(
      absoluteSec(getLayer(archive, `records.item-${index}-label`).end),
      17,
    );
  }
};

const assertQuoteBehavior = async () => {
  const lineReveal = await compileFixture("visual-lf-quote-card.json");
  const quoteLines = lineReveal.layers.filter((layer) =>
    /^quote\.quote-line-\d+$/.test(layer.id),
  );
  assert.ok(quoteLines.length >= 2);
  assert.deepEqual(
    quoteLines.map((layer) => absoluteSec(layer.start)),
    quoteLines
      .map((layer) => absoluteSec(layer.start))
      .sort((left, right) => left - right),
  );
  assert.ok(
    quoteLines.every((layer) => absoluteSec(layer.end) === 18),
  );
  assert.ok(
    absoluteSec(getLayer(lineReveal, "quote.attribution").start) >
      absoluteSec(quoteLines.at(-1).start),
  );

  const typewriterInput = InputProjectV1Schema.parse({
    id: "typewriter-verification",
    fps: 30,
    resolution: { width: 1920, height: 1080 },
    selectedTargetId: "youtube_horizontal_16_9",
    script: [{
      id: "typed",
      type: "quote_card",
      duration: 12,
      quote: "A deterministic sentence appears one character at a time.",
      quoteRevealMode: "typewriter",
      quoteRevealSpeed: 16,
    }],
  });
  const first = await compile({ type: "project", project: typewriterInput });
  const second = await compile({ type: "project", project: typewriterInput });
  assert.deepEqual(first, second);
  const typedQuote = getLayer(first, "typed.quote");
  const typewriter = typedQuote.effects.find(
    (effect) => effect.type === "typewriter",
  );
  assert.ok(typewriter);
  assert.ok(typewriter.speed > 0);
};

const assertStatAndChapterBehavior = async () => {
  const stat = await compileFixture("visual-lf-stat-bomb.json");
  const statLayer = getLayer(stat, "stat.stat");
  const label = getLayer(stat, "stat.label");
  const supporting = getLayer(stat, "stat.supporting");
  assert.ok(absoluteSec(statLayer.start) < absoluteSec(label.start));
  assert.ok(absoluteSec(label.start) < absoluteSec(supporting.start));
  assert.ok(absoluteSec(label.start) - absoluteSec(statLayer.start) < 1.5);
  const cleanScale = statLayer.effects.find(
    (effect) => effect.type === "zoom",
  );
  assert.ok(cleanScale);
  assert.ok(cleanScale.from >= 0.95);
  assert.equal(
    statLayer.effects.some((effect) => effect.type === "pan"),
    false,
  );

  const chapter = await compileFixture("visual-lf-chapter-card.json");
  assert.equal(absoluteSec(getLayer(chapter, "chapter.chapter-background").start), 0);
  assert.ok(absoluteSec(getLayer(chapter, "chapter.chapter").start) > 0);
  assert.ok(
    absoluteSec(getLayer(chapter, "chapter.chapter").start) <
      absoluteSec(getLayer(chapter, "chapter.title").start),
  );
};

const assertCinematicAndBulletBehavior = async () => {
  const cinematic = await compileFixture("visual-lf-cinematic-pan.json");
  const image = getLayer(cinematic, "archive-pan.image");
  const movement = image.effects.find(
    (effect) =>
      effect.type === "zoom" &&
      effect.id?.endsWith("cinematic-single-pass-scale"),
  );
  const finalHold = image.effects.find(
    (effect) =>
      effect.type === "zoom" &&
      effect.id?.endsWith("cinematic-final-scale"),
  );
  assert.ok(movement);
  assert.ok(finalHold);
  assert.equal(absoluteSec(movement.end), absoluteSec(finalHold.start));
  assert.equal(finalHold.from, finalHold.to);
  assert.equal(
    image.effects.some((effect) => effect.id?.includes("loop")),
    false,
  );

  const bullets = await compileFixture("visual-lf-bullet-stack.json");
  const starts = [1, 2, 3, 4, 5].map((index) =>
    absoluteSec(getLayer(bullets, `findings.bullet-${index}`).start),
  );
  assert.deepEqual(starts, [...starts].sort((left, right) => left - right));
  assert.equal(new Set(starts).size, starts.length);
};

const assertContractValidation = () => {
  const invalidSpeed = InputProjectV1Schema.safeParse({
    id: "invalid-quote-speed",
    fps: 30,
    resolution: { width: 1920, height: 1080 },
    script: [{
      id: "quote",
      type: "quote_card",
      duration: 8,
      quote: "Invalid speed",
      quoteRevealSpeed: 0,
    }],
  });
  assert.equal(invalidSpeed.success, false);
};

assertContractValidation();
await assertFixtureDeterminism();
await assertDeskBehavior();
await assertQuoteBehavior();
await assertStatAndChapterBehavior();
await assertCinematicAndBulletBehavior();

console.log("phase-5b2-lf-verification-ok");
