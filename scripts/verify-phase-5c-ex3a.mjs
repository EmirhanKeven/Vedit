import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { compile } from "@vedit/compiler";
import {
  InputProjectV1Schema,
  RenderProjectV1Schema,
} from "@vedit/contracts";

const fixtureRoot = path.resolve("examples/projects");

const compileFixture = async (name) => {
  const input = InputProjectV1Schema.parse(
    JSON.parse(await readFile(path.join(fixtureRoot, name), "utf8")),
  );
  return {
    input,
    project: await compile({ type: "project", project: input }),
  };
};

const getLayer = (project, id) => {
  const layer = project.layers.find((candidate) => candidate.id === id);
  assert.ok(layer, `Expected layer ${id}`);
  return layer;
};

const px = (value) => {
  assert.match(value, /^\d+(?:\.\d+)?px$/);
  return Number.parseFloat(value);
};

const absoluteSec = (value) => {
  assert.equal(value.type, "absolute");
  return value.sec;
};

const assertClose = (actual, expected, message) => {
  assert.ok(Math.abs(actual - expected) <= 1, `${message}: ${actual} vs ${expected}`);
};

const assertVisualContinuity = (project, expectedRadius) => {
  const transition = getLayer(project, "ex-003.ex-003-item-1-image");
  const focus = getLayer(
    project,
    "ex-004.ex-004-focus-badge-thumbnail",
  );
  const transitionLabel = getLayer(project, "ex-003.ex-003-item-1-label");
  const focusZoom = transition.effects.find(
    (effect) =>
      effect.type === "zoom" &&
      effect.id?.endsWith("-camera-focus"),
  );
  const focusFade = transition.effects.find(
    (effect) =>
      effect.type === "opacity" &&
      effect.from === 1 &&
      effect.to === 0,
  );

  assert.ok(focusZoom);
  assert.ok(focusFade);
  assert.equal(transition.style?.borderRadius, expectedRadius);
  assert.equal(
    focus.style?.borderRadius,
    expectedRadius === "50%" ? "50%" : "8px",
  );
  assert.equal(
    transition.effects.some((effect) => effect.type === "translate"),
    true,
    "Badge mode must move the overview through a camera-style pan.",
  );
  assert.equal(focusFade.to, 0);
  assert.ok(
    transitionLabel.effects.some(
      (effect) => effect.type === "opacity" && effect.to === 0,
    ),
  );
  assert.ok(px(focus.style.width) <= 92);
  assert.ok(px(focus.style.height) <= 92);
};

const assertStableNextSelection = (project) => {
  const nextSceneLayers = project.layers.filter((layer) =>
    layer.id.startsWith("ex-006.ex-006-item-"),
  );
  assert.ok(nextSceneLayers.length > 0);
  assert.equal(
    nextSceneLayers.some((layer) =>
      layer.effects.some((effect) => effect.type === "pan" || effect.type === "translate"),
    ),
    false,
    "Next-item selection must not drift the whole overview board",
  );
  const selectedImage = getLayer(project, "ex-006.ex-006-item-2-image");
  assert.equal(
    selectedImage.effects.some(
      (effect) => effect.type === "zoom" && effect.id?.includes("-selected"),
    ),
    false,
    "Next-item selection must not introduce a local pop scale.",
  );
};

const assertFocusTextRegions = (project) => {
  const badge = getLayer(
    project,
    "ex-004.ex-004-focus-badge-thumbnail",
  );
  const heading = getLayer(project, "ex-004.ex-004-heading");
  assert.equal(heading.textAlign, "center");
  assert.ok(badge.position.x < project.resolution.width * 0.12);
  assert.ok(badge.position.y < project.resolution.height * 0.14);
  assert.ok(badge.position.x < heading.position.x);
  assert.ok(badge.position.y < heading.position.y);
};

const assertHelperGraphics = (project) => {
  const names = new Set(project.layers.map((layer) => layer.name.split(" / ").at(-1)));
  for (const name of [
    "Arrow Connector Line",
    "Arrow Connector Head",
    "Connector Label",
    "Comparison Vector Arrow Shaft",
    "Comparison Vector Arrow Head",
    "Image Label Strip",
  ]) {
    assert.equal(names.has(name), true, `Missing explainer helper ${name}`);
  }
};

const mental = await compileFixture("visual-explained-mental-disorders.json");
const government = await compileFixture("visual-explained-government.json");
const story = await compileFixture("visual-explained-story-canvas.json");

for (const fixture of [mental, government, story]) {
  assert.equal(RenderProjectV1Schema.safeParse(fixture.project).success, true);
  assert.ok(fixture.input.explainedVideo.durations.overviewSec >= 3);
  assert.ok(fixture.input.explainedVideo.durations.focusTransitionSec >= 0.9);
  assertFocusTextRegions(fixture.project);
  assertStableNextSelection(fixture.project);
}

assertVisualContinuity(mental.project, "50%");
assertVisualContinuity(government.project, "4px");
assertVisualContinuity(story.project, "50%");

for (const project of [mental.project, government.project, story.project]) {
  const focus = getLayer(
    project,
    "ex-004.ex-004-focus-badge-thumbnail",
  );
  assert.ok(px(focus.style.width) < project.resolution.width * 0.1);
  assert.ok(px(focus.style.height) < project.resolution.height * 0.16);
  const fadedBoardLayers = project.layers.filter(
    (layer) =>
      layer.id.startsWith("ex-003.ex-003-item-") &&
      !layer.id.includes("item-1"),
  );
  assert.ok(
    fadedBoardLayers.every((layer) =>
      layer.effects.some(
        (effect) => effect.type === "opacity" && effect.to === 0,
      ),
    ),
  );
}

const lightBackgrounds = mental.project.layers.filter((layer) =>
  layer.name.endsWith("/ Scene Background"),
);
assert.ok(lightBackgrounds.length > 0);
assert.ok(
  lightBackgrounds.every(
    (layer) => layer.style?.backgroundColor === "#F7F8FA",
  ),
);

const governmentFocus = getLayer(
  government.project,
  "ex-004.ex-004-focus-badge-thumbnail",
);
assert.notEqual(governmentFocus.style?.borderRadius, "50%");
assert.equal(governmentFocus.style?.width, governmentFocus.style?.height);

assertHelperGraphics(story.project);

for (const name of ["Image Label Strip"]) {
  const layers = story.project.layers.filter((layer) =>
    layer.name.endsWith(`/ ${name}`),
  );
  assert.ok(layers.length > 0);
  assert.ok(
    layers.every(
      (layer) =>
        layer.style?.backgroundColor === undefined &&
        layer.style?.border === undefined,
    ),
  );
}

const hiddenInput = InputProjectV1Schema.parse({
  ...story.input,
  id: "explained-hidden-anchor",
  explainedVideo: {
    ...story.input.explainedVideo,
    focusDisplayMode: "inline_anchor",
    focusAnchorMode: "hidden",
  },
});
const hiddenProject = await compile({ type: "project", project: hiddenInput });
assert.equal(
  hiddenProject.layers.some((layer) =>
    layer.name.endsWith("/ Primary Visual"),
  ),
  false,
);
const hiddenTransitionImage = getLayer(
  hiddenProject,
  "ex-003.ex-003-item-1-image",
);
assert.ok(
  hiddenTransitionImage.effects.some(
    (effect) =>
      effect.type === "opacity" &&
      effect.from === 1 &&
      effect.to === 0,
  ),
);
assert.equal(
  hiddenTransitionImage.effects.some(
    (effect) => effect.type === "pan" || effect.type === "translate" || effect.type === "zoom",
  ),
  false,
);

console.log("phase-5c-ex3a-verification-ok");
