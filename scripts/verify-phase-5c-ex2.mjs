import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { compile } from "@vedit/compiler";
import {
  InputProjectV1Schema,
  RenderProjectV1Schema,
} from "@vedit/contracts";

const fixturePath = path.resolve(
  "examples/projects/visual-explained-story-canvas.json",
);

const compileFixture = async () => {
  const input = InputProjectV1Schema.parse(
    JSON.parse(await readFile(fixturePath, "utf8")),
  );
  const project = await compile({ type: "project", project: input });
  return { ...project, layers: project.layers.flatMap((layer) => layer.type === "group" ? layer.children : [layer]) };
};

const getLayer = (project, id) => {
  const layer = project.layers.find((candidate) => candidate.id === id);
  assert.ok(layer, `Expected layer ${id}`);
  return layer;
};

const absoluteSec = (time) => {
  assert.equal(time.type, "absolute");
  return time.sec;
};

const assertStoryCanvasOutput = async () => {
  const first = await compileFixture();
  const second = await compileFixture();
  assert.equal(RenderProjectV1Schema.safeParse(first).success, true);
  assert.deepEqual(first, second);

  const names = new Set(first.layers.map((layer) => layer.name.split(" / ").at(-1)));
  for (const name of [
    "Focus Badge Thumbnail",
    "Focus Badge Progress Ring",
    "Focus Badge Label",
    "Supporting Visual",
    "Supporting Caption",
    "Arrow Connector Line",
    "Arrow Connector Head",
    "Connector Label",
    "Image Label Strip",
    "Subtitle Line",
    "Item Takeaway",
    "Comparison Vector Arrow Shaft",
    "Comparison Vector Arrow Head",
  ]) {
    assert.equal(names.has(name), true, `Missing compiled story layer ${name}`);
  }

  assert.equal(names.has("Content Surface"), false);
  assert.equal(names.has("Item Summary"), false);

  const serialized = JSON.stringify(first);
  for (const token of [
    '"beats"',
    '"subject_reveal"',
    '"support_caption"',
    '"concept_link"',
    '"mini_example"',
    '"image_triplet"',
    '"comparison_pair"',
    '"takeaway"',
    '"subtitle_line"',
    '"accumulate"',
    '"replace"',
    '"temporary"',
    '"delaySec"',
    '"holdSec"',
    '"exitSec"',
    '"canvas_right"',
    '"subtitle_lane"',
  ]) {
    assert.equal(serialized.includes(token), false, `Leaked authoring token ${token}`);
  }

  const subject = getLayer(first, "ex-004.main-symbol-image");
  const miniExample = getLayer(first, "ex-004.small-example-image");
  const triplet = getLayer(first, "ex-004.three-uses-1-image");
  const subtitle = getLayer(first, "ex-004.spoken-line-text");
  const focusAnchor = getLayer(
    first,
    "ex-004.ex-004-focus-badge-thumbnail",
  );
  const accumulated = getLayer(first, "ex-008.paired-meaning-left-image");
  const comparisonAnchor = getLayer(
    first,
    "ex-008.ex-008-focus-badge-thumbnail",
  );

  assert.ok(absoluteSec(subject.end) < absoluteSec(miniExample.start));
  assert.equal(absoluteSec(miniExample.end), absoluteSec(triplet.start));
  assert.ok(absoluteSec(subtitle.end) < absoluteSec(focusAnchor.end));
  assert.ok(
    Math.abs(
      absoluteSec(accumulated.end) -
        (absoluteSec(comparisonAnchor.end) - 0.15),
    ) < 0.000001,
  );
  assert.ok(subtitle.position.y > first.resolution.height * 0.68);
  assert.equal(focusAnchor.style?.borderRadius, "50%");
  assert.equal(
    first.layers.some((layer) => layer.name.endsWith("/ Primary Visual")),
    false,
  );
  assert.equal(
    first.layers.some(
      (layer) =>
        layer.name.endsWith("/ Before After Badge") ||
        (layer.type === "text" &&
          (layer.content.includes("THEN") ||
            layer.content.includes("NOW"))),
    ),
    false,
  );
};

const assertContractValidation = () => {
  const duplicateBeatIds = InputProjectV1Schema.safeParse({
    id: "invalid-story-beats",
    fps: 30,
    resolution: { width: 1280, height: 720 },
    explainedVideo: {
      type: "explained_video",
      title: "Invalid Beats",
      items: [
        {
          id: "one",
          title: "One",
          summary: "One",
          overviewAssetId: "one",
          beats: [
            { id: "same", type: "support_caption", text: "A" },
            { id: "same", type: "takeaway", text: "B" },
          ],
        },
        {
          id: "two",
          title: "Two",
          summary: "Two",
          overviewAssetId: "two",
        },
      ],
    },
  });
  assert.equal(duplicateBeatIds.success, false);

  const invalidTriplet = InputProjectV1Schema.safeParse({
    id: "invalid-triplet",
    fps: 30,
    resolution: { width: 1280, height: 720 },
    explainedVideo: {
      type: "explained_video",
      title: "Invalid Triplet",
      items: [
        {
          id: "one",
          title: "One",
          summary: "One",
          overviewAssetId: "one",
          beats: [{
            id: "triplet",
            type: "image_triplet",
            items: [{ assetId: "a" }, { assetId: "b" }],
          }],
        },
        {
          id: "two",
          title: "Two",
          summary: "Two",
          overviewAssetId: "two",
        },
      ],
    },
  });
  assert.equal(invalidTriplet.success, false);
};

assertContractValidation();
await assertStoryCanvasOutput();

console.log("phase-5c-ex2-verification-ok");
