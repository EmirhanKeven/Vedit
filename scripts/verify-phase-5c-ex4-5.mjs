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
const compileFixture = async (name) => {
  const input = InputProjectV1Schema.parse(JSON.parse(await readFile(path.resolve("examples/projects", name), "utf8")));
  return { input, project: await compile({ type: "project", project: input }) };
};
const isCamera = (effect) => (effect.type === "translate" || effect.type === "zoom") && effect.id.includes("camera");
const frameRange = (effect, fps) => ({
  start: Math.ceil(effect.start.sec * fps),
  end: Math.ceil(effect.end.sec * fps),
});

for (const fixture of fixtures) {
  const { input, project } = await compileFixture(fixture);
  assert.equal(input.explainedVideo.overviewTitleDuringZoom, "fade_before_focus");
  assert.equal(RenderProjectV1Schema.safeParse(project).success, true);
  const groups = project.layers.filter((layer) => layer.type === "group");
  assert.ok(groups.length >= input.explainedVideo.items.length * 2);
  const ids = [
    ...project.layers.map((layer) => layer.id),
    ...groups.flatMap((group) => group.children.map((child) => child.id)),
  ];
  assert.equal(new Set(ids).size, ids.length);

  for (const group of groups) {
    assert.ok(group.children.some((child) => child.name.endsWith("/ Item Image")));
    assert.ok(group.children.some((child) => child.name.endsWith("/ Item Label")));
    assert.equal(group.children.some((child) => child.effects.some(isCamera)), false);
    assert.equal(group.children.some((child) => child.effects.some((effect) => effect.type === "pan")), false);
    const images = group.children.filter((child) => child.name.endsWith("/ Item Image"));
    const labels = group.children.filter((child) => child.name.endsWith("/ Item Label"));
    assert.equal(images.length, labels.length);
    for (let index = 0; index < images.length; index += 1) {
      assert.equal(images[index].position.x, labels[index].position.x);
      assert.ok(labels[index].position.y > images[index].position.y);
    }
  }

  const moving = groups.filter((group) => group.effects.some((effect) => effect.type === "zoom"));
  assert.ok(moving.length >= input.explainedVideo.items.length * 2);
  for (const group of moving) {
    const zooms = group.effects.filter((effect) => effect.type === "zoom");
    const translations = group.effects.filter((effect) => effect.type === "translate");
    assert.ok(zooms[0] && translations[0]);
    assert.equal(zooms[0].start.sec, translations[0].start.sec);
    assert.equal(zooms[0].end.sec, translations[0].end.sec);
    if (zooms.length === 2) {
      assert.equal(zooms[0].end.sec, zooms[1].start.sec);
      assert.equal(zooms[1].from, zooms[1].to);
      assert.equal(translations[1].fromX, translations[1].toX);
      assert.equal(translations[1].fromY, translations[1].toY);
      const zoomFrames = zooms.map((effect) => frameRange(effect, project.fps));
      const translateFrames = translations.map((effect) => frameRange(effect, project.fps));
      assert.equal(zoomFrames[0].end, zoomFrames[1].start);
      assert.equal(translateFrames[0].end, translateFrames[1].start);
    }
  }

  const titles = project.layers.filter((layer) => layer.type === "text" && layer.name.endsWith("/ Video Heading"));
  assert.ok(titles.length > 0);
  assert.equal(titles.some((title) => title.effects.some(isCamera)), false);
  const focusTitle = titles.find((title) => title.id.startsWith("ex-003."));
  assert.ok(focusTitle);
  const titleFade = focusTitle.effects.find((effect) => effect.type === "opacity" && effect.to === 0);
  const focusGroup = moving.find((group) => group.id.startsWith("ex-003."));
  const hold = focusGroup.effects.filter((effect) => effect.type === "zoom").at(-1);
  assert.ok(titleFade && hold);
  assert.equal(titleFade.end.sec, hold.start.sec);
  assert.ok(titleFade.start.sec < titleFade.end.sec);
  assert.ok(focusTitle.position.y >= input.target.safeZones.title.y + input.target.safeZones.title.height / 2);

  const badges = project.layers.filter((layer) => layer.id.includes("focus-badge"));
  assert.ok(badges.length > 0);
  assert.equal(badges.some((badge) => badge.type === "group" || badge.effects.some(isCamera)), false);
  for (const group of moving.filter((candidate) => candidate.effects.filter((effect) => effect.type === "zoom").length === 2)) {
    const scene = Number.parseInt(group.id.slice(3, 6), 10);
    const nextPrefix = `ex-${String(scene + 1).padStart(3, "0")}.`;
    const badge = badges.find((candidate) => candidate.id.startsWith(nextPrefix));
    assert.ok(badge);
    assert.ok(Math.ceil(group.end.sec * project.fps) <= Math.ceil(badge.start.sec * project.fps));
  }
  assert.equal(project.layers.some((layer) => layer.type === "image" && /ex-003-item-1-image$/.test(layer.id)), false);
  assert.equal(JSON.stringify(project).includes("overviewTitleDuringZoom"), false);
}

const legacyInput = InputProjectV1Schema.parse(JSON.parse(await readFile("examples/projects/test-project.json", "utf8")));
const legacy = await compile({ type: "project", project: legacyInput });
assert.equal(legacy.layers.some((layer) => layer.type === "group"), false);
assert.equal(RenderProjectV1Schema.safeParse(legacy).success, true);

console.log("phase-5c-ex4-5-verification-ok");
