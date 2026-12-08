import type {
  BulletStackScriptSceneV1,
  InputLayerV1,
  InputSceneV1,
} from "@vedit/contracts";

import {
  assertChoreographyEndFits,
  createRevealSchedule,
} from "../../choreography/index.js";
import { resolveMotionPreset } from "../../motion/index.js";
import { createBackdropLayers } from "../../scene-primitives/index.js";
import { textLayer, type CompileScenePresetInput } from "../types.js";

export const compileBulletStack = ({
  scene,
  placement,
  theme,
  target,
  choreography,
}: CompileScenePresetInput<BulletStackScriptSceneV1>): InputSceneV1 => {
  const durationSec = placement.endSec - placement.startSec;
  const schedule = createRevealSchedule({
    itemCount: scene.bullets.length,
    includeHeader: false,
    choreography,
  });
  const latestGroup = schedule.groups.at(-1);

  assertChoreographyEndFits({
    sceneId: scene.id,
    sceneDurationSec: durationSec,
    latestContentEndSec: latestGroup?.holdEndSec ?? choreography.introSec,
    choreography,
  });

  const layers: InputLayerV1[] = [
    ...createBackdropLayers({
      id: "bullets",
      startSec: 0,
      endSec: durationSec,
      theme,
      target,
    }),
    ...scene.bullets.map((bullet, index) => {
      const group = schedule.groups.find((candidate) =>
        candidate.itemIndexes.includes(index),
      );
      if (!group) {
        throw new Error(`Missing reveal timing for bullet ${index + 1}.`);
      }
      return textLayer({
        id: `bullet-${index + 1}`,
        name: `Bullet ${index + 1}`,
        content: `- ${bullet}`,
        startSec: group.startSec,
        endSec: durationSec,
        zIndex: 5 + index,
        position: {
          token: "stage.center",
          offsetY: (index - (scene.bullets.length - 1) / 2) * 84,
        },
        theme,
        target,
        typographyRole: "body",
        textAlign: "left",
        effects: resolveMotionPreset({
          id: `bullet-${index + 1}-in`,
          preset: choreography.enterMotion ?? "fade_in",
          startSec: group.startSec,
          endSec: group.enterEndSec,
          theme,
        }).effects,
        padding: "0 96px",
      });
    }),
  ];

  return {
    id: scene.id,
    title: scene.voiceover,
    kind: "body",
    start: { type: "absolute", sec: placement.startSec },
    durationSec,
    layers,
  };
};
