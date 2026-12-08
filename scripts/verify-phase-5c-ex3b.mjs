import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { compile } from "@vedit/compiler";
import { InputProjectV1Schema } from "@vedit/contracts";

const compileFixture = async (name) => {
  const input = InputProjectV1Schema.parse(
    JSON.parse(
      await readFile(path.resolve("examples/projects", name), "utf8"),
    ),
  );
  return {
    input,
    project: await compile({ type: "project", project: input }),
  };
};

const layer = (project, id) => {
  const result = project.layers.find((candidate) => candidate.id === id);
  assert.ok(result, `Expected layer ${id}`);
  return result;
};

const px = (value) => Number.parseFloat(value);

for (const fixtureName of [
  "visual-explained-mental-disorders.json",
  "visual-explained-government.json",
  "visual-explained-story-canvas.json",
]) {
  const { input, project } = await compileFixture(fixtureName);
  const primary = layer(
    project,
    "ex-004.ex-004-focus-badge-thumbnail",
  );
  const transitionLabel = layer(
    project,
    "ex-003.ex-003-item-1-label",
  );

  assert.equal(input.explainedVideo.focusDisplayMode, "badge_top_left");
  assert.ok(primary.position.x < project.resolution.width * 0.12);
  assert.ok(primary.position.y < project.resolution.height * 0.16);
  assert.ok(px(primary.style.width) <= 92);
  assert.ok(px(primary.style.height) <= 92);
  assert.ok(
    transitionLabel.effects.some(
      (effect) =>
        effect.type === "opacity" &&
        effect.to === 0,
    ),
  );
  assert.equal(
    project.layers.some((candidate) =>
      candidate.name.endsWith("/ Primary Visual"),
    ),
    false,
  );
}

const story = await compileFixture("visual-explained-story-canvas.json");
for (const name of ["Image Label Strip"]) {
  const helperLayers = story.project.layers.filter((candidate) =>
    candidate.name.endsWith(`/ ${name}`),
  );
  assert.ok(helperLayers.length > 0);
  assert.ok(helperLayers.every(
    (candidate) =>
      candidate.style?.backgroundColor === undefined &&
      candidate.style?.border === undefined,
  ));
}

const hiddenInput = InputProjectV1Schema.parse({
  ...story.input,
  id: "explained-hidden-anchor-verification",
  explainedVideo: {
    ...story.input.explainedVideo,
    focusDisplayMode: "inline_anchor",
    focusAnchorMode: "hidden",
  },
});
const hiddenProject = await compile({
  type: "project",
  project: hiddenInput,
});
assert.equal(
  hiddenProject.layers.some((candidate) =>
    candidate.name.endsWith("/ Primary Visual"),
  ),
  false,
);

console.log("phase-5c-ex3b-verification-ok");
