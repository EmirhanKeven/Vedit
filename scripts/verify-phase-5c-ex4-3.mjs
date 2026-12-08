import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { compile } from "@vedit/compiler";
import { InputProjectV1Schema, RenderProjectV1Schema } from "@vedit/contracts";

const fixtures = [
  "visual-explained-mental-disorders.json",
  "visual-explained-government.json",
  "visual-explained-story-canvas.json",
];

const px = (value) => Number.parseFloat(value);
const compileFixture = async (name) => {
  const input = InputProjectV1Schema.parse(JSON.parse(
    await readFile(path.resolve("examples/projects", name), "utf8"),
  ));
  return { input, project: await compile({ type: "project", project: input }) };
};
const layer = (project, id) => {
  const result = project.layers.find((candidate) => candidate.id === id);
  assert.ok(result, `Expected layer ${id}`);
  return result;
};
const zooms = (candidate) => candidate.effects.filter((effect) => effect.type === "zoom");

for (const fixture of fixtures) {
  const { input, project } = await compileFixture(fixture);
  assert.equal(RenderProjectV1Schema.safeParse(project).success, true);
  const transitionImages = project.layers.filter((candidate) =>
    candidate.id.startsWith("ex-003.") && candidate.name.endsWith("/ Item Image"),
  );
  const transitionLabels = project.layers.filter((candidate) =>
    candidate.id.startsWith("ex-003.") && candidate.name.endsWith("/ Item Label"),
  );
  assert.ok(transitionImages.length >= 2);

  // Selection has no local scale or selection outline: all overview images
  // share the exact camera scale envelope.
  for (const image of transitionImages) {
    assert.equal(image.style.border, transitionImages[0].style.border);
    assert.equal(zooms(image).some((effect) => effect.id?.includes("selected")), false);
    const camera = zooms(image).filter((effect) => effect.id?.includes("camera"));
    assert.equal(camera.length, 2);
    assert.equal(camera[0].from, 1);
    assert.equal(camera[0].to, camera[1].from);
    assert.equal(camera[1].from, camera[1].to);
    assert.equal(camera[0].end.sec, camera[1].start.sec);
  }
  const baseline = zooms(transitionImages[0]).map((effect) => [effect.from, effect.to, effect.start.sec, effect.end.sec]);
  for (const image of transitionImages.slice(1)) {
    assert.deepEqual(zooms(image).map((effect) => [effect.from, effect.to, effect.start.sec, effect.end.sec]), baseline);
  }

  // Image/label pairs have matching camera timelines, so relative board
  // geometry can only change through the one shared camera transform.
  for (const label of transitionLabels) {
    assert.deepEqual(zooms(label).map((effect) => [effect.from, effect.to, effect.start.sec, effect.end.sec]), baseline);
  }
  const heading = layer(project, "ex-003.ex-003-heading");
  assert.equal(zooms(heading).length, 0);
  const titleFade = heading.effects.find((effect) => effect.type === "opacity" && effect.to === 0);
  assert.ok(titleFade);
  assert.ok(titleFade.end.sec <= baseline[0][2]);

  const selected = layer(project, "ex-003.ex-003-item-1-image");
  const fade = selected.effects.find((effect) => effect.type === "opacity" && effect.to === 0);
  const hold = zooms(selected).find((effect) => effect.id?.endsWith("camera-arrival-hold"));
  assert.ok(fade && hold);
  assert.equal(fade.start.sec, hold.start.sec + input.explainedVideo.cameraArrivalHoldSec);
  assert.ok(selected.end.sec <= layer(project, "ex-004.ex-004-focus-badge-thumbnail").start.sec);

  const focusHeading = layer(project, "ex-004.ex-004-heading");
  assert.equal(focusHeading.textAlign, "center");
  assert.equal(focusHeading.position.x, project.resolution.width / 2);
  assert.ok(px(focusHeading.style.width) >= project.resolution.width * 0.65);
  const focusText = project.layers.filter((candidate) => candidate.id.startsWith("ex-004.") && candidate.name.endsWith("/ Supporting Caption"));
  for (const text of focusText) {
    assert.equal(text.textAlign, "center");
    assert.equal(text.position.x, project.resolution.width / 2);
    assert.ok(text.position.x - px(text.style.width) / 2 >= input.target.safeZones.action.x);
    assert.ok(text.position.x + px(text.style.width) / 2 <= input.target.safeZones.action.x + input.target.safeZones.action.width);
  }

  const serialized = JSON.stringify(project);
  assert.equal(serialized.includes("overviewSelectionStyle"), false);
  assert.equal(serialized.includes("comparisonArrowStyle"), false);
  assert.equal(serialized.includes("overviewTitleDuringZoom"), false);
}

const story = await compileFixture("visual-explained-story-canvas.json");
assert.ok(story.project.layers.some((candidate) => candidate.name.endsWith("/ Comparison Vector Arrow Shaft")));
assert.equal(story.project.layers.some((candidate) => candidate.name.endsWith("/ Comparison Arrow Head")), false);
assert.equal(story.project.layers.some((candidate) => candidate.type === "text" && /THEN|NOW/.test(candidate.content)), false);

console.log("phase-5c-ex4-3-verification-ok");
