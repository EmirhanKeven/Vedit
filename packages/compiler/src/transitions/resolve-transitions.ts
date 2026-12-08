import type { InputEffectV1, InputSceneV1 } from "@vedit/contracts";

import type { ResolvedScenePlacement } from "../timeline/index.js";

const absolute = (sec: number) => ({ type: "absolute" as const, sec });

const opacityEnvelope = (
  startSec: number,
  endSec: number,
  from: number,
  to: number,
): InputEffectV1 => ({
  type: "opacity",
  start: absolute(startSec),
  end: absolute(endSec),
  easing: "easeInOut",
  from,
  to,
});

export const applySceneTransitions = (
  scene: InputSceneV1,
  placement: ResolvedScenePlacement,
): InputSceneV1 => {
  const sceneDurationSec = placement.endSec - placement.startSec;
  const transitionIn =
    placement.transitionIn && placement.transitionIn.type !== "cut"
      ? opacityEnvelope(0, placement.transitionIn.durationSec, 0, 1)
      : undefined;
  const transitionOut =
    placement.transitionOut && placement.transitionOut.type !== "cut"
      ? opacityEnvelope(
          Math.max(0, sceneDurationSec - placement.transitionOut.durationSec),
          sceneDurationSec,
          1,
          0,
        )
      : undefined;

  if (!transitionIn && !transitionOut) {
    return scene;
  }

  return {
    ...scene,
    layers: scene.layers.map((layer) => {
      if (layer.type === "audio") {
        return layer;
      }

      return {
        ...layer,
        effects: [
          ...layer.effects,
          ...(transitionIn ? [transitionIn] : []),
          ...(transitionOut ? [transitionOut] : []),
        ],
      };
    }),
  };
};

