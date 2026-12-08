import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { compile } from "@vedit/compiler";
import {
  InputProjectV1Schema,
  RenderProjectV1Schema,
} from "@vedit/contracts";

const fixtureNames = [
  "visual-explained-mental-disorders.json",
  "visual-explained-government.json",
  "visual-explained-story-canvas.json",
];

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

const findLayer = (project, id) => {
  const result = project.layers.find((candidate) => candidate.id === id);
  assert.ok(result, `Expected layer ${id}`);
  return result;
};

const px = (value) => {
  assert.match(value, /^\d+(?:\.\d+)?px$/);
  return Number.parseFloat(value);
};

for (const fixtureName of fixtureNames) {
  const { input, project } = await compileFixture(fixtureName);
  const explained = input.explainedVideo;
  assert.ok(explained);
  assert.equal(explained.focusDisplayMode, "badge_top_left");
  assert.equal(explained.returnToOverviewBetweenItems, true);
  assert.equal(explained.cameraArrivalHoldSec, 0.5);
  assert.equal(explained.comparisonBridgeMode, "arrow");
  assert.equal(RenderProjectV1Schema.safeParse(project).success, true);

  const thumbnail = findLayer(
    project,
    "ex-004.ex-004-focus-badge-thumbnail",
  );
  const label = findLayer(project, "ex-004.ex-004-focus-badge-label");
  assert.equal(thumbnail.name.endsWith("/ Focus Badge Thumbnail"), true);
  assert.equal(label.name.endsWith("/ Focus Badge Label"), true);
  const actionSafe = input.target.safeZones.action;
  const thumbnailWidth = px(thumbnail.style.width);
  const thumbnailHeight = px(thumbnail.style.height);
  assert.ok(thumbnailWidth <= 94);
  assert.ok(thumbnailHeight <= 94);
  if (explained.focusBadgeShape === "circle") {
    assert.ok(thumbnailWidth > 60);
  } else {
    assert.equal(thumbnailWidth, 60);
  }
  assert.ok(label.fontSize >= 12);
  assert.equal(label.textAlign, "center");
  assert.ok(label.content.split("\n").length <= 2);
  assert.equal(label.position.x, thumbnail.position.x);
  assert.ok(label.position.y > thumbnail.position.y + thumbnailHeight / 2);
  assert.ok(thumbnail.position.x - thumbnailWidth / 2 >= actionSafe.x);
  assert.ok(thumbnail.position.y - thumbnailHeight / 2 >= actionSafe.y);
  assert.ok(
    label.position.x - px(label.style.width) / 2 >= actionSafe.x,
  );
  assert.ok(thumbnail.position.x < project.resolution.width * 0.13);
  assert.ok(thumbnail.position.y < project.resolution.height * 0.18);

  assert.equal(
    project.layers.some((candidate) =>
      candidate.name.endsWith("/ Primary Visual"),
    ),
    false,
  );
  assert.equal(
    project.layers.some(
      (candidate) =>
        candidate.id.startsWith("ex-004.") &&
        candidate.name.endsWith("/ Item Surface"),
    ),
    false,
  );

  const transitionImage = findLayer(
    project,
    "ex-003.ex-003-item-1-image",
  );
  const transitionLabel = findLayer(
    project,
    "ex-003.ex-003-item-1-label",
  );
  assert.ok(
    transitionImage.effects.some(
      (effect) =>
        effect.type === "zoom" &&
        effect.from === 1 &&
        effect.to > 1,
    ),
  );
  assert.ok(
    transitionImage.effects.some(
      (effect) =>
        effect.type === "opacity" &&
        effect.from === 1 &&
        effect.to === 0,
    ),
  );
  assert.ok(
    transitionImage.effects.some((effect) => effect.type === "translate"),
  );
  assert.ok(
    transitionLabel.effects.some(
      (effect) => effect.type === "opacity" && effect.to === 0,
    ),
  );
  const adjacentImage = findLayer(
    project,
    "ex-003.ex-003-item-2-image",
  );
  const selectedCameraZoom = transitionImage.effects.find(
    (effect) => effect.type === "zoom" && effect.id?.endsWith("-camera-focus"),
  );
  const adjacentCameraZoom = adjacentImage.effects.find(
    (effect) => effect.type === "zoom" && effect.id?.endsWith("-camera-focus"),
  );
  assert.ok(selectedCameraZoom);
  assert.ok(adjacentCameraZoom);
  assert.equal(selectedCameraZoom.to, adjacentCameraZoom.to);
  const arrivalHold = transitionImage.effects.find(
    (effect) =>
      effect.type === "zoom" &&
      effect.id?.endsWith("-camera-arrival-hold"),
  );
  const transitionFade = transitionImage.effects.find(
    (effect) =>
      effect.type === "opacity" &&
      effect.from === 1 &&
      effect.to === 0,
  );
  assert.ok(arrivalHold);
  assert.ok(transitionFade);
  assert.equal(arrivalHold.from, arrivalHold.to);
  assert.equal(arrivalHold.start.sec, selectedCameraZoom.end.sec);
  assert.ok(
    Math.abs(
      transitionFade.start.sec -
        arrivalHold.start.sec -
        explained.cameraArrivalHoldSec,
    ) < 0.000001,
  );
  assert.equal(arrivalHold.end.sec, transitionImage.end.sec);
  assert.ok(thumbnail.start.sec >= transitionImage.end.sec);

  const returnImage = findLayer(project, "ex-005.ex-005-item-1-image");
  const nextImage = findLayer(project, "ex-006.ex-006-item-2-image");
  assert.ok(
    returnImage.effects.some(
      (effect) =>
        effect.type === "opacity" &&
        effect.from === 0 &&
        effect.to > 0,
    ),
  );
  assert.equal(
    nextImage.effects.some(
      (effect) => effect.type === "zoom" && effect.id?.includes("selected"),
    ),
    false,
  );

  if (explained.focusBadgeProgress) {
    const progressLayers = project.layers.filter(
      (layer) =>
        layer.id.startsWith("ex-004.ex-004-focus-badge-progress-") &&
        !layer.id.endsWith("-track"),
    );
    assert.equal(progressLayers.length, 24);
    assert.ok(
      progressLayers.every(
        (layer, index) =>
          layer.start.sec >= thumbnail.start.sec &&
          layer.start.sec < thumbnail.end.sec &&
          (index === 0 ||
            layer.start.sec > progressLayers[index - 1].start.sec),
      ),
    );
    assert.ok(
      progressLayers.every(
        (layer) => layer.end.sec === thumbnail.end.sec,
      ),
    );

    if (explained.focusBadgeShape === "circle") {
      const track = findLayer(
        project,
        "ex-004.ex-004-focus-badge-progress-ring-track",
      );
      assert.equal(track.position.x, thumbnail.position.x);
      assert.equal(track.position.y, thumbnail.position.y);
      assert.equal(px(track.style.width), thumbnailWidth + 10);
      assert.equal(px(track.style.height), thumbnailHeight + 10);
      assert.match(progressLayers[0].style.background, /4\.166/);
      assert.match(progressLayers.at(-1).style.background, /100%/);
    } else {
      const track = findLayer(
        project,
        "ex-004.ex-004-focus-badge-progress-bar-track",
      );
      assert.equal(px(track.style.height), 3);
      assert.ok(
        px(progressLayers[0].style.width) <
          px(progressLayers.at(-1).style.width),
      );
    }

    const secondProgressLayers = project.layers.filter(
      (layer) =>
        layer.id.startsWith("ex-008.ex-008-focus-badge-progress-") &&
        !layer.id.endsWith("-track"),
    );
    assert.equal(secondProgressLayers.length, 24);
    assert.equal(
      secondProgressLayers[0].start.sec,
      findLayer(
        project,
        "ex-008.ex-008-focus-badge-thumbnail",
      ).start.sec,
    );
    assert.equal(
      secondProgressLayers.at(-1).end.sec,
      findLayer(
        project,
        "ex-008.ex-008-focus-badge-thumbnail",
      ).end.sec,
    );
  }

  const heading = findLayer(project, "ex-004.ex-004-heading");
  assert.equal(heading.textAlign, "center");
  assert.ok(Math.abs(heading.position.x - project.resolution.width / 2) <= 1);
  assert.ok(px(heading.style.width) > project.resolution.width * 0.5);

  const boundedFocusText = project.layers.filter(
    (layer) =>
      layer.type === "text" &&
      layer.id.startsWith("ex-004.") &&
      [
        "Item Heading",
        "Supporting Caption",
        "Item Takeaway",
        "Subtitle Line",
      ].some((name) => layer.name.endsWith(`/ ${name}`)),
  );
  for (const textLayer of boundedFocusText) {
    const width = px(textLayer.style.width);
    const left =
      textLayer.textAlign === "center"
        ? textLayer.position.x - width / 2
        : textLayer.position.x;
    assert.ok(left >= actionSafe.x - 1, `${textLayer.id} exceeds safe left`);
    assert.ok(
      left + width <= actionSafe.x + actionSafe.width + 1,
      `${textLayer.id} exceeds safe right`,
    );
  }

  const serialized = JSON.stringify(project);
  for (const authoringField of [
    "focusDisplayMode",
    "focusBadgeShape",
    "focusBadgeProgress",
    "overviewVisualShape",
    "returnToOverviewBetweenItems",
    "cameraArrivalHoldSec",
    "comparisonBridgeMode",
    "bridgeMode",
  ]) {
    assert.equal(
      serialized.includes(authoringField),
      false,
      `RenderProjectV1 leaked ${authoringField}`,
    );
  }
}

const invalidHold = InputProjectV1Schema.safeParse({
  id: "invalid-camera-hold",
  fps: 30,
  resolution: { width: 1280, height: 720 },
  explainedVideo: {
    type: "explained_video",
    title: "Invalid hold",
    cameraArrivalHoldSec: -0.1,
    items: [
      {
        id: "one",
        title: "One",
        summary: "One",
        overviewAssetId: "one",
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
assert.equal(invalidHold.success, false);

const story = await compileFixture("visual-explained-story-canvas.json");
assert.ok(
  story.project.layers.some((layer) =>
    layer.name.endsWith("/ Comparison Vector Arrow Shaft"),
  ),
);
assert.ok(
  story.project.layers.some((layer) =>
    layer.name.endsWith("/ Comparison Vector Arrow Head"),
  ),
);
assert.equal(
  story.project.layers.some(
    (layer) =>
      layer.name.endsWith("/ Before After Badge") ||
      (layer.type === "text" &&
        (layer.content.includes("THEN") || layer.content.includes("NOW"))),
  ),
  false,
);

console.log("phase-5c-ex4-verification-ok");
