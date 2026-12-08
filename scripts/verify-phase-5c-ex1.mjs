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
  "visual-explained-government.json",
  "visual-explained-mental-disorders.json",
];

const readFixture = async (name) =>
  InputProjectV1Schema.parse(
    JSON.parse(await readFile(path.join(fixtureRoot, name), "utf8")),
  );

const flattenGroups = (project) => ({
  ...project,
  layers: project.layers.flatMap((layer) => layer.type === "group"
    ? layer.children.map((child, index) => index === 0
      ? { ...child, effects: [...child.effects, ...layer.effects] }
      : child)
    : [layer]),
});

const compileFixture = async (name) =>
  flattenGroups(await compile({ type: "project", project: await readFixture(name) }));

const assertNoExplainedGrammarLeak = (project) => {
  const serialized = JSON.stringify(project);
  for (const token of [
    "explainedVideo",
    "explained_video",
    "overviewItemStyle",
    "overviewLayout",
    "explained_video_intro",
    "explained_overview_board",
    "explained_focus_transition",
    "explained_item_focus",
    "explained_return_to_overview",
    "explained_slide_to_next",
    "explained_final_overview",
    '"selected"',
    '"completed"',
    '"upcoming"',
  ]) {
    assert.equal(
      serialized.includes(token),
      false,
      `Render project leaked compiler-only token ${token}`,
    );
  }
};

const assertAbsoluteTiming = (project) => {
  for (const layer of project.layers) {
    assert.equal(layer.start.type, "absolute");
    assert.equal(layer.end.type, "absolute");
    assert.ok(layer.end.sec > layer.start.sec);
    for (const effect of layer.effects) {
      if (effect.start) {
        assert.equal(effect.start.type, "absolute");
      }
      if (effect.end) {
        assert.equal(effect.end.type, "absolute");
      }
    }
  }
};

const assertExplainedFixtureDeterminism = async () => {
  for (const fixtureName of fixtureNames) {
    const first = await compileFixture(fixtureName);
    const second = await compileFixture(fixtureName);
    assert.equal(RenderProjectV1Schema.safeParse(first).success, true);
    assert.deepEqual(first, second);
    assertNoExplainedGrammarLeak(first);
    assertAbsoluteTiming(first);
    assert.ok(first.layers.length > 20);
  }
};

const assertCircularOverviewCards = async () => {
  const project = await compileFixture(
    "visual-explained-mental-disorders.json",
  );
  const circularImages = project.layers.filter(
    (layer) =>
      layer.type === "image" &&
      layer.name.endsWith("/ Item Image") &&
      layer.style?.borderRadius === "50%",
  );
  const labels = project.layers.filter(
    (layer) =>
      layer.type === "text" && layer.name.endsWith("/ Item Label"),
  );
  const focusBadges = project.layers.filter(
    (layer) =>
      layer.type === "image" &&
      layer.name.endsWith("/ Focus Badge Thumbnail"),
  );

  assert.ok(circularImages.length >= 4);
  assert.ok(labels.length >= 4);
  assert.equal(focusBadges.length, 4);
  assert.ok(
    circularImages.every(
      (layer) =>
        layer.style?.width?.endsWith("px") &&
        layer.style.width === layer.style.height &&
        layer.style.objectFit === "cover",
    ),
  );
  assert.ok(
    labels.some((layer) => layer.content.includes("\n")),
    "Expected at least one wrapped multi-line overview label.",
  );
  assert.ok(
    circularImages.some((layer) =>
      layer.effects.some(
        (effect) =>
          effect.type === "zoom" &&
          effect.id?.endsWith("-board-camera-zoom"),
      ),
    ),
    "Expected the overview camera to zoom toward the selected circle.",
  );
  assert.ok(
    circularImages.some((layer) =>
      layer.effects.some(
        (effect) =>
          effect.type === "zoom" &&
          effect.id?.endsWith("-board-camera-zoom") &&
          effect.from > effect.to,
      ),
    ),
    "Expected the overview camera to return to its board position.",
  );

  const initialUpcomingImage = project.layers.find(
    (layer) =>
      layer.type === "image" &&
      layer.id === "ex-002.ex-002-item-2-image",
  );
  assert.ok(initialUpcomingImage);
  assert.equal(
    initialUpcomingImage.effects.some(
      (effect) =>
        effect.type === "pan" ||
        effect.type === "translate" ||
        effect.type === "zoom" ||
        effect.type === "shake",
    ),
    false,
    "Non-selected explained overview items must remain stable.",
  );

  const focusHeading = project.layers.find(
    (layer) =>
      layer.type === "text" && layer.name.endsWith("/ Item Heading"),
  );
  const contentSurface = project.layers.find(
    (layer) =>
      layer.type === "text" && layer.name.endsWith("/ Content Surface"),
  );
  assert.ok(focusHeading);
  assert.equal(contentSurface, undefined);
  assert.equal(
    project.layers.some((layer) => layer.name.endsWith("/ Item Summary")),
    false,
  );
  assert.ok(
    project.layers.some((layer) =>
      layer.name.endsWith("/ Supporting Caption"),
    ),
  );
  assert.ok(focusHeading.fontSize <= 48);

  const lightBackground = project.layers.find(
    (layer) =>
      layer.type === "text" &&
      layer.id === "ex-002.ex-002-base-background",
  );
  assert.ok(lightBackground);
  assert.equal(lightBackground.style?.backgroundColor, "#F7F8FA");
  assert.equal(lightBackground.zIndex, 0);

  assert.ok(
    focusBadges.every(
      (layer) =>
        layer.style?.borderRadius === "50%" &&
        layer.effects.every((effect) => effect.type !== "zoom"),
    ),
    "Explained light focus visuals should preserve circular identity without idle zoom.",
  );
};

const assertBasicCardFallback = async () => {
  const project = await compileFixture("visual-explained-government.json");
  const itemImages = project.layers.filter(
    (layer) =>
      layer.type === "image" && layer.name.endsWith("/ Item Image"),
  );
  assert.ok(itemImages.length >= 3);
  assert.ok(
    itemImages.some((layer) => layer.style?.borderRadius !== "50%"),
    "Expected government fixture to use the basic card fallback.",
  );
};

const assertLegacyProjectStillCompiles = async () => {
  const legacy = InputProjectV1Schema.parse(
    JSON.parse(
      await readFile(
        path.join(fixtureRoot, "visual-dark-lore-cinematic-pan.json"),
        "utf8",
      ),
    ),
  );
  const project = await compile({ type: "project", project: legacy });
  assert.equal(RenderProjectV1Schema.safeParse(project).success, true);
  assert.equal(
    project.layers.some((layer) => layer.id === "cinematic.image"),
    true,
  );
};

const assertContractValidation = () => {
  const duplicateIds = InputProjectV1Schema.safeParse({
    id: "invalid-explained-project",
    fps: 30,
    resolution: { width: 1280, height: 720 },
    explainedVideo: {
      type: "explained_video",
      title: "Invalid",
      items: [
        {
          id: "same",
          title: "One",
          summary: "First",
          overviewAssetId: "one",
        },
        {
          id: "same",
          title: "Two",
          summary: "Second",
          overviewAssetId: "two",
        },
      ],
    },
  });
  assert.equal(duplicateIds.success, false);
};

assertContractValidation();
await assertExplainedFixtureDeterminism();
await assertCircularOverviewCards();
await assertBasicCardFallback();
await assertLegacyProjectStillCompiles();

console.log("phase-5c-ex1-verification-ok");
