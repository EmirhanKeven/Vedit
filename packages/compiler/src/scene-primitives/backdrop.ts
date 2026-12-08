import type { InputLayerV1, OutputTargetV1 } from "@vedit/contracts";

import { textLayer } from "../scene-presets/types.js";
import type { SceneTheme } from "../themes/index.js";

export const createBackdropLayers = (input: {
  id: string;
  startSec: number;
  endSec: number;
  theme: SceneTheme;
  target: OutputTargetV1;
  background?: string;
  overlay?: string;
  vignette?: boolean;
  zIndex?: number;
}): InputLayerV1[] => {
  const zIndex = input.zIndex ?? -20;
  const background = input.background ?? input.theme.colors.background;
  const isSolidBackground = !background.includes("gradient(");
  const layers: InputLayerV1[] = [
    textLayer({
      id: `${input.id}-background`,
      name: "Scene Background",
      content: " ",
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex,
      position: { token: "stage.center" },
      theme: input.theme,
      target: input.target,
      typographyRole: "label",
      width: "100%",
      height: "100%",
      padding: "0",
      ...(isSolidBackground
        ? { backgroundColor: background }
        : { background }),
    }),
  ];

  if (input.overlay) {
    layers.push(
      textLayer({
        id: `${input.id}-overlay`,
        name: "Scene Overlay",
        content: " ",
        startSec: input.startSec,
        endSec: input.endSec,
        zIndex: zIndex + 1,
        position: { token: "stage.center" },
        theme: input.theme,
        target: input.target,
        typographyRole: "label",
        width: "100%",
        height: "100%",
        padding: "0",
        background: input.overlay,
      }),
    );
  }

  if (input.vignette) {
    layers.push(
      textLayer({
        id: `${input.id}-vignette`,
        name: "Scene Vignette",
        content: " ",
        startSec: input.startSec,
        endSec: input.endSec,
        zIndex: zIndex + 2,
        position: { token: "stage.center" },
        theme: input.theme,
        target: input.target,
        typographyRole: "label",
        width: "100%",
        height: "100%",
        padding: "0",
        background: `radial-gradient(circle at center, transparent 38%, ${input.theme.colors.vignette} 100%)`,
      }),
    );
  }

  return layers;
};
