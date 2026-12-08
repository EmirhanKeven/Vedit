import type { BrollCycleScriptSceneV1, InputLayerV1, InputSceneV1 } from "@vedit/contracts";

import { absolute, imageLayer, opacity, textLayer, zoom, type CompileScenePresetInput } from "../types.js";

const videoLayer = (input: {
  id: string;
  name: string;
  assetId: string;
  startSec: number;
  endSec: number;
  zIndex: number;
}): InputLayerV1 => ({
  id: input.id,
  name: input.name,
  type: "video",
  assetId: input.assetId,
  start: absolute(input.startSec),
  end: absolute(input.endSec),
  effects: [opacity(`${input.id}-in`, input.startSec, input.startSec + 0.25, 0, 1)],
  zIndex: input.zIndex,
  volume: 0,
  trimStart: 0,
});

const isVideoAsset = (assetId: string): boolean => /\.(mp4|mov|webm|mkv)$/i.test(assetId);

export const compileBrollCycle = ({
  scene,
  placement,
  theme,
  target,
}: CompileScenePresetInput<BrollCycleScriptSceneV1>): InputSceneV1 => {
  const durationSec = placement.endSec - placement.startSec;
  const segmentSec = durationSec / scene.assetIds.length;
  const layers: InputLayerV1[] = scene.assetIds.map((assetId, index) => {
    const startSec = index * segmentSec;
    const endSec = index === scene.assetIds.length - 1 ? durationSec : (index + 1) * segmentSec + 0.12;

    if (isVideoAsset(assetId)) {
      return videoLayer({
        id: `broll-${index + 1}`,
        name: `B-roll ${index + 1}`,
        assetId,
        startSec,
        endSec,
        zIndex: index,
      });
    }

    return imageLayer({
      id: `broll-${index + 1}`,
      name: `B-roll ${index + 1}`,
      assetId,
      startSec,
      endSec,
      zIndex: index,
      theme,
      target,
      effects: [
        opacity(`broll-${index + 1}-in`, startSec, startSec + 0.25, 0, 1),
        zoom(`broll-${index + 1}-zoom`, startSec, endSec, 1.02, 1.08),
      ],
    });
  });

  if (scene.title) {
    layers.push(
      textLayer({
        id: "title",
        name: "B-roll Title",
        content: scene.title,
        startSec: 0.25,
        endSec: durationSec,
        zIndex: 20,
        position: { token: "safe.title" },
        theme,
        target,
        typographyRole: "title",
        effects: [opacity("title-in", 0.25, 0.75, 0, 1)],
      }),
    );
  }

  return {
    id: scene.id,
    title: scene.title ?? scene.voiceover,
    kind: "body",
    start: { type: "absolute", sec: placement.startSec },
    durationSec,
    layers,
  };
};
